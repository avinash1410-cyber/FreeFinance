import os
import re
import uuid
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from .models import UserBrokerAccount
from .services.upstox_service import UpstoxBrokerService


def get_current_or_default_user(request):
    """Returns the authenticated user or falls back to the first user for demo/testing."""
    if request.user and request.user.is_authenticated:
        return request.user
    first_user = User.objects.first()
    return first_user


class BrokerStatusView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_current_or_default_user(request)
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
    permission_classes = [AllowAny]

    def get(self, request):
        broker = request.query_params.get("broker", "UPSTOX").upper()
        redirect_uri = request.query_params.get("redirect_uri")

        if broker == "UPSTOX":
            auth_url = UpstoxBrokerService.get_auth_url(redirect_uri)
            return Response({
                "broker": "UPSTOX",
                "auth_url": auth_url,
                "instructions": (
                    "Authorize FreeFinance on Upstox. "
                    "You will be redirected back with an authorization code."
                )
            })

        return Response({"error": f"Broker '{broker}' is not supported yet."}, status=status.HTTP_400_BAD_REQUEST)


class BrokerCallbackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, broker_name="upstox"):
        return self._handle_callback(request, broker_name)

    def post(self, request, broker_name="upstox"):
        return self._handle_callback(request, broker_name)

    def _handle_callback(self, request, broker_name):
        code = request.GET.get("code") or request.data.get("code")
        redirect_uri = request.GET.get("redirect_uri") or request.data.get("redirect_uri")

        if not code:
            return Response({"error": "Authorization code is required"}, status=status.HTTP_400_BAD_REQUEST)

        user = get_current_or_default_user(request)
        if not user:
            return Response({"error": "User session not found"}, status=status.HTTP_401_UNAUTHORIZED)

        # Exchange code for access token
        token_data = UpstoxBrokerService.exchange_code_for_token(code, redirect_uri)
        if "error" in token_data:
            return Response({"error": token_data["error"]}, status=status.HTTP_400_BAD_REQUEST)

        # Save or update broker account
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

        # Sync verification status with Trader profile
        try:
            from trader.models import Trader
            Trader.objects.filter(cust__user=user).update(
                is_verified=True,
                upstox_ucc=acc.broker_user_id
            )
        except Exception as e:
            print(f"[Trader verification sync error]: {e}")

        # If accessed via browser redirect, smoothly return to frontend UI
        if request.method == "GET":
            from django.shortcuts import redirect
            return redirect(f"http://localhost:3000/?upstox_connected=true&ucc={acc.broker_user_id}&broker=UPSTOX")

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
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_current_or_default_user(request)
        if not user:
            return Response({"holdings": [], "total_portfolio_value": 0}, status=status.HTTP_200_OK)

        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        if not acc:
            return Response({
                "connected": False,
                "message": "No Demat broker account linked. Connect Upstox or activate Sandbox mode.",
                "holdings": []
            }, status=status.HTTP_200_OK)

        holdings = UpstoxBrokerService.get_holdings(acc.access_token, is_sandbox=acc.is_sandbox)

        # Compute portfolio summary statistics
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
    """
    Returns active Demat broker session and auto-generates JWT tokens for the frontend.
    Allows seamless auto-login when a broker account is linked.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_current_or_default_user(request)
        if not user:
            return Response({"authenticated": False}, status=status.HTTP_200_OK)

        acc = UserBrokerAccount.objects.filter(user=user, is_active=True).first()
        refresh = RefreshToken.for_user(user)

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
            "tokens": {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            }
        }, status=status.HTTP_200_OK)


class BrokerFundsView(APIView):
    """
    Fetches real-time funds, cash balance, and margin directly from Upstox via official API.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_current_or_default_user(request)
        if not user:
            return Response({"error": "User not authenticated"}, status=status.HTTP_401_UNAUTHORIZED)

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
    permission_classes = [AllowAny]

    def post(self, request):
        user = get_current_or_default_user(request)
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
    """One-click connect to test Demat features immediately while waiting for Upstox KYC approval."""
    permission_classes = [AllowAny]

    def post(self, request):
        user = get_current_or_default_user(request)
        if not user:
            # Create a default demo user if none exists
            user, _ = User.objects.get_or_create(username="demouser", defaults={"email": "demo@freefinance.com"})

        acc, _ = UserBrokerAccount.objects.update_or_create(
            user=user,
            broker_name="UPSTOX",
            defaults={
                "broker_user_id": "UCC_UPSTOX_DEMO",
                "broker_user_name": f"{user.username} (Upstox Demo)",
                "access_token": "sandbox_token_demo_mode",
                "is_sandbox": True,
                "is_active": True
            }
        )

        # Sync verification status with Trader profile
        try:
            from trader.models import Trader
            Trader.objects.filter(cust__user=user).update(
                is_verified=True,
                upstox_ucc=acc.broker_user_id
            )
        except Exception as e:
            print(f"[Trader sandbox verification sync error]: {e}")

        return Response({
            "status": "SUCCESS",
            "message": "Connected to Upstox Sandbox Demat Account! You can now test portfolio and trades.",
            "account": {
                "broker": acc.broker_name,
                "ucc": acc.broker_user_id,
                "name": acc.broker_user_name,
                "is_sandbox": True
            }
        }, status=status.HTTP_200_OK)


class BrokerDisconnectView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user = get_current_or_default_user(request)
        if user:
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
    Determines whether user is verified via Upstox Demat or restricted to view-only mode on http://localhost:3000/.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        user = get_current_or_default_user(request)
        if not user or not user.is_authenticated:
            return Response({
                "is_authenticated": False,
                "is_demat_verified": False,
                "view_only": True,
                "message": "User not authenticated. View-only mode active on http://localhost:3000/."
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
            "is_sandbox": acc.is_sandbox if acc else False,
            "is_trader": is_trader,
            "is_trader_verified": is_trader_verified,
            "allowed_actions": ["VIEW", "TRADE", "PORTFOLIO", "HIRE"] if is_verified else ["VIEW_ONLY"]
        }, status=status.HTTP_200_OK)


class BrokerSSOLoginRegisterView(APIView):
    """
    Seamless Demat Broker SSO:
    Registers or logs in a user using their connected Broker identity (Upstox, Zerodha, Groww, Angel One, Dhan).
    Creates a verified account and issues JWT tokens directly without manual forms.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        broker_name = request.data.get("broker_name", "UPSTOX").upper()
        raw_ucc = request.data.get("ucc")
        if not raw_ucc:
            raw_ucc = f"{broker_name[:4]}_{uuid.uuid4().hex[:6].upper()}"

        display_name = request.data.get("name") or f"{broker_name.title()} Trader ({raw_ucc})"
        is_sandbox = request.data.get("is_sandbox", True)
        access_token = request.data.get("access_token") or f"broker_token_{uuid.uuid4().hex}"

        # If user is already authenticated in session
        if request.user and request.user.is_authenticated:
            user = request.user
        else:
            safe_ucc = re.sub(r'[^a-zA-Z0-9_]', '_', raw_ucc.lower())
            username = f"{broker_name.lower()}_{safe_ucc}"
            email = request.data.get("email") or f"{username}@broker.freefinance.internal"

            user, created = User.objects.get_or_create(username=username, defaults={
                "email": email,
                "first_name": display_name[:30]
            })
            if created:
                user.set_unusable_password()
                user.save()

        # Ensure Customer record exists
        from account.models import Customer
        cust, _ = Customer.objects.get_or_create(user=user, defaults={
            "phone": "9876543210",
            "add": "India",
            "balance": 100000
        })

        # Save/update UserBrokerAccount
        acc, _ = UserBrokerAccount.objects.update_or_create(
            user=user,
            broker_name=broker_name,
            defaults={
                "broker_user_id": raw_ucc,
                "broker_user_name": display_name,
                "access_token": access_token,
                "is_sandbox": is_sandbox,
                "is_active": True
            }
        )

        # Mark Trader as verified via this broker
        from trader.models import Trader
        trader, _ = Trader.objects.get_or_create(cust=cust, defaults={
            "Trader": True,
            "is_verified": True,
            "upstox_ucc": raw_ucc
        })
        trader.Trader = True
        trader.is_verified = True
        trader.upstox_ucc = raw_ucc
        trader.save()

        # Issue JWT tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            "status": "SUCCESS",
            "message": f"Successfully connected & authenticated via {broker_name} Demat account!",
            "tokens": {
                "refresh": str(refresh),
                "access": str(refresh.access_token)
            },
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "display_name": display_name,
                "broker": broker_name,
                "ucc": raw_ucc,
                "is_verified": True,
                "is_sandbox": is_sandbox
            }
        }, status=status.HTTP_200_OK)


