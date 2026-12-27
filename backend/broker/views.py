import base64
import os
import re
import uuid
from urllib.parse import urlencode, unquote
from django.core import signing
from django.shortcuts import redirect
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from .models import UserBrokerAccount
from .services.upstox_service import UpstoxBrokerService


OAUTH_STATE_SIGNER = signing.TimestampSigner(salt="freefinance-upstox-oauth-state")
OAUTH_STATE_MAX_AGE_SECONDS = 900  # 15 minutes


def encode_oauth_state(user_id: int) -> str:
    """Return a URL-safe [A-Za-z0-9_-] signed OAuth state token (no colons or padding)."""
    signed = OAUTH_STATE_SIGNER.sign(str(user_id)).encode("utf-8")
    return base64.urlsafe_b64encode(signed).decode("ascii").rstrip("=")


def decode_oauth_state(raw_state: str) -> int:
    """Decode & verify an OAuth state token, handling URL-encoded or legacy TimestampSigner values."""
    cleaned = unquote((raw_state or "").strip())
    if not cleaned:
        raise signing.BadSignature("Empty state")
    if ":" not in cleaned:
        padded = cleaned + "=" * (-len(cleaned) % 4)
        cleaned = base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8")
    return int(OAUTH_STATE_SIGNER.unsign(cleaned, max_age=OAUTH_STATE_MAX_AGE_SECONDS))


def get_frontend_url() -> str:
    return os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")


def get_authenticated_user(request):
    """Returns only the genuinely authenticated user (never falls back to another user)."""
    if request.user and request.user.is_authenticated:
        return request.user
    return None


class BrokerStatusView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_authenticated_user(request)
        if not user:
            return Response({"connected": False, "accounts": []}, status=status.HTTP_200_OK)

        accounts = UserBrokerAccount.objects.filter(user=user, is_active=True)
        data = []
        for acc in accounts:
            data.append({
                "id": acc.id,
                "broker_name": acc.broker_name,
                "broker_user_id": acc.broker_user_id,
                "broker_user_name": acc.broker_user_name,
                "is_sandbox": acc.is_sandbox,
                "connected_at": acc.created_at.isoformat(),
            })

        return Response({
            "connected": len(data) > 0,
            "primary_broker": data[0] if data else None,
            "accounts": data
        }, status=status.HTTP_200_OK)


class BrokerAuthUrlView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        broker = request.query_params.get("broker", "UPSTOX").upper()
        redirect_uri = request.query_params.get("redirect_uri")

        if broker == "UPSTOX":
            api_key = os.getenv("UPSTOX_API_KEY", "").strip()
            if not api_key:
                return Response(
                    {"error": "Upstox OAuth is not configured on this server (missing UPSTOX_API_KEY). Use Sandbox Demo Mode or contact admin."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            signed_state = encode_oauth_state(request.user.id)
            auth_url = UpstoxBrokerService.get_auth_url(redirect_uri=redirect_uri, state=signed_state)
            return Response({
                "broker": "UPSTOX",
                "auth_url": auth_url,
                "instructions": (
                    "Authorize FreeFinance on Upstox. "
                    "You will be redirected back with an authorization code."
                )
            })

        return Response({"error": f"Live OAuth for '{broker}' is not supported yet."}, status=status.HTTP_400_BAD_REQUEST)


class BrokerCallbackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, broker_name="upstox"):
        return self._handle_callback(request, broker_name)

    def post(self, request, broker_name="upstox"):
        return self._handle_callback(request, broker_name)

    def _handle_callback(self, request, broker_name):
        code = request.GET.get("code") or request.data.get("code")
        state = request.GET.get("state") or request.data.get("state")
        redirect_uri = request.GET.get("redirect_uri") or request.data.get("redirect_uri")
        frontend_url = get_frontend_url()

        if not code:
            if request.method == "GET":
                return redirect(f"{frontend_url}/register?broker_error=missing_code")
            return Response({"error": "Authorization code is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Resolve user strictly from signed OAuth state or authenticated JWT (never User.objects.first())
        user = get_authenticated_user(request)
        if state:
            try:
                user_id = decode_oauth_state(state)
                user = User.objects.filter(id=user_id).first()
            except signing.SignatureExpired:
                print("[BrokerCallback] OAuth state expired")
                if request.method == "GET":
                    return redirect(f"{frontend_url}/register?broker_error=state_expired")
                return Response({"error": "OAuth state expired. Please try connecting again."}, status=status.HTTP_400_BAD_REQUEST)
            except (signing.BadSignature, ValueError, Exception) as state_err:
                print(f"[BrokerCallback] Invalid OAuth state ({type(state_err).__name__}, len={len(str(state))})")
                if request.method == "GET":
                    return redirect(f"{frontend_url}/register?broker_error=invalid_state")
                return Response({"error": "Invalid OAuth state"}, status=status.HTTP_400_BAD_REQUEST)

        if not user:
            if request.method == "GET":
                return redirect(f"{frontend_url}/login?broker_error=auth_required")
            return Response({"error": "Authentication required to link a broker account"}, status=status.HTTP_401_UNAUTHORIZED)

        # Exchange code for access token
        token_data = UpstoxBrokerService.exchange_code_for_token(code, redirect_uri)
        if "error" in token_data:
            if request.method == "GET":
                return redirect(f"{frontend_url}/register?{urlencode({'broker_error': token_data['error'][:120]})}")
            return Response({"error": token_data["error"]}, status=status.HTTP_400_BAD_REQUEST)

        # Save or update broker account for this exact user
        acc, _ = UserBrokerAccount.objects.update_or_create(
            user=user,
            broker_name=broker_name.upper(),
            defaults={
                "broker_user_id": token_data.get("user_id", "DEMO-UCC"),
                "broker_user_name": token_data.get("user_name", "Upstox User"),
                "access_token": token_data.get("access_token"),
                "is_sandbox": token_data.get("is_sandbox", False),
                "is_active": True
            }
        )

        # Sync verification status with existing Trader profile only (do not auto-promote investors to traders)
        if not acc.is_sandbox:
            try:
                from trader.models import Trader
                Trader.objects.filter(cust__user=user).update(
                    is_verified=True,
                    upstox_ucc=acc.broker_user_id
                )
            except Exception as e:
                print(f"[Trader verification sync error]: {e}")

        # If accessed via browser redirect, return to live FRONTEND_URL
        if request.method == "GET":
            params = urlencode({
                "upstox_connected": "true",
                "ucc": acc.broker_user_id,
                "broker": broker_name.upper()
            })
            return redirect(f"{frontend_url}/?{params}")

        return Response({
            "status": "SUCCESS",
            "message": f"Successfully connected to {broker_name.upper()} Demat Account!",
            "account": {
                "id": acc.id,
                "broker": acc.broker_name,
                "ucc": acc.broker_user_id,
                "name": acc.broker_user_name,
                "is_sandbox": acc.is_sandbox
            }
        }, status=status.HTTP_200_OK)


class BrokerHoldingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        if not acc:
            return Response({
                "connected": False,
                "message": "No Demat broker account linked. Connect Upstox or activate Sandbox mode.",
                "holdings": []
            }, status=status.HTTP_200_OK)

        holdings = UpstoxBrokerService.get_holdings(acc.access_token, is_sandbox=acc.is_sandbox)

        total_current_value = sum(h["quantity"] * h["last_price"] for h in holdings)
        total_invested_value = sum(h["quantity"] * h["average_price"] for h in holdings)
        total_pnl = total_current_value - total_invested_value
        total_pnl_pct = (total_pnl / total_invested_value * 100) if total_invested_value else 0.0

        return Response({
            "connected": True,
            "broker": acc.broker_name,
            "ucc": acc.broker_user_id,
            "is_sandbox": acc.is_sandbox,
            "total_current_value": round(total_current_value, 2),
            "total_invested_value": round(total_invested_value, 2),
            "total_pnl": round(total_pnl, 2),
            "total_pnl_pct": round(total_pnl_pct, 2),
            "holdings": holdings
        }, status=status.HTTP_200_OK)


class BrokerSessionView(APIView):
    """Returns active Demat broker session for the currently authenticated user only."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()

        return Response({
            "authenticated": True,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "name": acc.broker_user_name if acc else user.get_full_name() or user.username,
            },
            "broker": {
                "connected": acc is not None,
                "broker_name": acc.broker_name if acc else None,
                "ucc": acc.broker_user_id if acc else None,
                "name": acc.broker_user_name if acc else None,
                "is_sandbox": acc.is_sandbox if acc else False,
            },
        }, status=status.HTTP_200_OK)


class BrokerFundsView(APIView):
    """Fetches real-time funds, cash balance, and margin for the authenticated user."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        platform_balance = 0.0
        try:
            if hasattr(user, 'customer'):
                platform_balance = float(user.customer.balance or 0.0)
        except Exception:
            pass

        if not acc:
            return Response({
                "connected": False,
                "platform_balance": platform_balance,
                "funds": {}
            }, status=status.HTTP_200_OK)

        funds_data = UpstoxBrokerService.get_funds(acc.access_token, is_sandbox=acc.is_sandbox)
        return Response({
            "connected": True,
            "broker": acc.broker_name,
            "ucc": acc.broker_user_id,
            "account_holder": acc.broker_user_name,
            "is_sandbox": acc.is_sandbox,
            "platform_balance": platform_balance,
            "funds": funds_data
        }, status=status.HTTP_200_OK)


class BrokerOrderView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        symbol = request.data.get("symbol")
        quantity = request.data.get("quantity")
        side = request.data.get("side", "BUY").upper()
        order_type = request.data.get("order_type", "MARKET").upper()
        price = float(request.data.get("price", 0.0) or 0.0)

        if not symbol or not quantity:
            return Response({"error": "Symbol and quantity are required"}, status=status.HTTP_400_BAD_REQUEST)

        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        if not acc:
            return Response({
                "status": "REJECTED",
                "error": "No connected Demat broker account found. Please link your broker first."
            }, status=status.HTTP_400_BAD_REQUEST)

        res = UpstoxBrokerService.place_order(
            access_token=acc.access_token,
            symbol=symbol,
            quantity=int(quantity),
            side=side,
            order_type=order_type,
            price=price,
            is_sandbox=acc.is_sandbox
        )

        return Response(res, status=status.HTTP_200_OK if res.get("status") == "SUCCESS" else status.HTTP_400_BAD_REQUEST)


class BrokerSandboxConnectView(APIView):
    """Links a Sandbox Demo Demat account strictly to the currently logged-in user."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        broker_name = str(request.data.get("broker_name") or "UPSTOX").upper()
        raw_ucc = str(request.data.get("ucc") or "").strip()
        if not raw_ucc:
            raw_ucc = f"SANDBOX_{broker_name[:4]}_{uuid.uuid4().hex[:6].upper()}"
        display_name = str(request.data.get("name") or "").strip() or f"{user.username} (Sandbox Demo)"

        acc, _ = UserBrokerAccount.objects.update_or_create(
            user=user,
            broker_name=broker_name,
            defaults={
                "broker_user_id": raw_ucc,
                "broker_user_name": display_name,
                "access_token": f"sandbox_token_{uuid.uuid4().hex}",
                "is_sandbox": True,
                "is_active": True
            }
        )

        return Response({
            "status": "SUCCESS",
            "message": "Connected to Sandbox Demo Mode! You can now explore portfolio and simulated trades.",
            "account": {
                "broker": acc.broker_name,
                "ucc": acc.broker_user_id,
                "name": acc.broker_user_name,
                "is_sandbox": True
            }
        }, status=status.HTTP_200_OK)


class BrokerDisconnectView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        UserBrokerAccount.objects.filter(user=user).update(is_active=False)
        try:
            from trader.models import Trader
            Trader.objects.filter(cust__user=user).update(is_verified=False)
        except Exception:
            pass
        return Response({"status": "SUCCESS", "message": "Broker account disconnected."})


class BrokerVerificationStatusView(APIView):
    """
    Central verification endpoint.
    Returns verification status strictly for the authenticated user (view-only if logged out).
    """
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_authenticated_user(request)
        if not user:
            return Response({
                "is_authenticated": False,
                "is_demat_verified": False,
                "view_only": True,
                "message": "User not authenticated. View-only mode active."
            }, status=status.HTTP_200_OK)

        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        is_verified = bool(acc and acc.access_token)

        from trader.models import Trader
        trader = Trader.objects.filter(cust__user=user).first()
        is_trader = bool(trader and trader.Trader)
        is_trader_verified = bool(trader and trader.is_verified)

        return Response({
            "is_authenticated": True,
            "username": user.username,
            "is_demat_verified": is_verified,
            "view_only": not is_verified,
            "broker_name": acc.broker_name if acc else None,
            "ucc": acc.broker_user_id if acc else None,
            "broker_user_name": acc.broker_user_name if acc else None,
            "is_sandbox": acc.is_sandbox if acc else False,
            "is_trader": is_trader,
            "is_trader_verified": is_trader_verified,
            "allowed_actions": ["VIEW", "TRADE", "PORTFOLIO", "HIRE"] if is_verified else ["VIEW_ONLY"]
        }, status=status.HTTP_200_OK)


class BrokerSSOLoginRegisterView(APIView):
    """
    Links a broker sandbox account to an already authenticated user.
    No longer creates passwordless accounts, mints JWTs for arbitrary UCCs,
    grants free wallet balance, or auto-promotes investors to verified traders.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        broker_name = str(request.data.get("broker_name") or "UPSTOX").upper()
        raw_ucc = str(request.data.get("ucc") or "").strip()
        if not raw_ucc:
            raw_ucc = f"SANDBOX_{broker_name[:4]}_{uuid.uuid4().hex[:6].upper()}"
        display_name = str(request.data.get("name") or "").strip() or f"{user.username} ({broker_name.title()} Sandbox)"

        from account.models import Customer
        Customer.objects.get_or_create(user=user, defaults={"balance": 0})

        acc, _ = UserBrokerAccount.objects.update_or_create(
            user=user,
            broker_name=broker_name,
            defaults={
                "broker_user_id": raw_ucc,
                "broker_user_name": display_name,
                "access_token": f"sandbox_token_{uuid.uuid4().hex}",
                "is_sandbox": True,
                "is_active": True
            }
        )

        return Response({
            "status": "SUCCESS",
            "message": f"Sandbox demo account linked for {broker_name}.",
            "account": {
                "broker": acc.broker_name,
                "ucc": acc.broker_user_id,
                "name": acc.broker_user_name,
                "is_sandbox": True
            }
        }, status=status.HTTP_200_OK)
