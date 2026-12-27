import os
import uuid
import requests
from datetime import datetime, timezone


UPSTOX_API_KEY = os.getenv("UPSTOX_API_KEY", "")
UPSTOX_API_SECRET = os.getenv("UPSTOX_API_SECRET", "")
UPSTOX_REDIRECT_URI = os.getenv(
    "UPSTOX_REDIRECT_URI",
    "http://127.0.0.1:8000/api/broker/callback/upstox/"
)
UPSTOX_API_BASE = "https://api.upstox.com/v2"


class UpstoxBrokerService:
    """
    Handles Upstox OAuth 2.0 flow, portfolio synchronization, and order execution.
    Features automated Sandbox fallback for testing before user KYC approval.
    """

    @classmethod
    def get_auth_url(cls, redirect_uri: str = None, state: str = None) -> str:
        from urllib.parse import quote
        redirect = redirect_uri or os.getenv("UPSTOX_REDIRECT_URI", UPSTOX_REDIRECT_URI)
        api_key = os.getenv("UPSTOX_API_KEY", UPSTOX_API_KEY)
        url = (
            f"{UPSTOX_API_BASE}/login/authorization/dialog"
            f"?response_type=code&client_id={quote(api_key or '', safe='')}"
            f"&redirect_uri={quote(redirect, safe='')}"
        )
        if state:
            url += f"&state={quote(state, safe='')}"
        return url

    @classmethod
    def exchange_code_for_token(cls, code: str, redirect_uri: str = None) -> dict:
        """Exchanges OAuth authorization code for an Upstox access token."""
        redirect = redirect_uri or os.getenv("UPSTOX_REDIRECT_URI", UPSTOX_REDIRECT_URI)
        api_key = os.getenv("UPSTOX_API_KEY", UPSTOX_API_KEY)
        api_secret = os.getenv("UPSTOX_API_SECRET", UPSTOX_API_SECRET)

        # If dummy or sandbox code, return mock token
        if code.startswith("SANDBOX") or not api_key or not api_secret:
            return {
                "access_token": f"sandbox_token_{uuid.uuid4().hex}",
                "user_id": f"UCC_{code[-6:] if len(code) >= 6 else 'DEMO01'}",
                "user_name": "FreeFinance Demo Trader",
                "is_sandbox": True
            }

        url = f"{UPSTOX_API_BASE}/login/authorization/token"
        headers = {
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded"
        }
        data = {
            "code": code,
            "client_id": api_key,
            "client_secret": api_secret,
            "redirect_uri": redirect,
            "grant_type": "authorization_code"
        }

        try:
            res = requests.post(url, headers=headers, data=data, timeout=5.0)
            if res.status_code == 200:
                payload = res.json()
                return {
                    "access_token": payload.get("access_token"),
                    "user_id": payload.get("user_id"),
                    "user_name": payload.get("user_name", "Upstox User"),
                    "is_sandbox": False
                }
            return {
                "error": f"Upstox Auth Failed (HTTP {res.status_code}): {res.text}",
                "is_sandbox": False
            }
        except Exception as e:
            return {"error": f"Upstox connectivity error: {str(e)}", "is_sandbox": False}

    @classmethod
    def get_holdings(cls, access_token: str, is_sandbox: bool = False) -> list:
        """Fetches long-term equity demat holdings."""
        if is_sandbox or access_token.startswith("sandbox_token"):
            return [
                {
                    "symbol": "RELIANCE",
                    "company_name": "Reliance Industries Limited",
                    "isin": "INE002A01018",
                    "quantity": 25,
                    "average_price": 2850.00,
                    "last_price": 2980.50,
                    "pnl": round((2980.50 - 2850.00) * 25, 2),
                    "pnl_pct": round(((2980.50 - 2850.00) / 2850.00) * 100, 2),
                    "product": "CNC",
                },
                {
                    "symbol": "TCS",
                    "company_name": "Tata Consultancy Services Limited",
                    "isin": "INE467B01029",
                    "quantity": 10,
                    "average_price": 3720.00,
                    "last_price": 3845.00,
                    "pnl": round((3845.00 - 3720.00) * 10, 2),
                    "pnl_pct": round(((3845.00 - 3720.00) / 3720.00) * 100, 2),
                    "product": "CNC",
                },
                {
                    "symbol": "INFY",
                    "company_name": "Infosys Limited",
                    "isin": "INE009A01021",
                    "quantity": 40,
                    "average_price": 1420.00,
                    "last_price": 1495.20,
                    "pnl": round((1495.20 - 1420.00) * 40, 2),
                    "pnl_pct": round(((1495.20 - 1420.00) / 1420.00) * 100, 2),
                    "product": "CNC",
                },
                {
                    "symbol": "HDFCBANK",
                    "company_name": "HDFC Bank Limited",
                    "isin": "INE040A01034",
                    "quantity": 30,
                    "average_price": 1530.00,
                    "last_price": 1512.40,
                    "pnl": round((1512.40 - 1530.00) * 30, 2),
                    "pnl_pct": round(((1512.40 - 1530.00) / 1530.00) * 100, 2),
                    "product": "CNC",
                }
            ]

        url = f"{UPSTOX_API_BASE}/portfolio/long-term-holdings"
        headers = {
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}"
        }
        try:
            res = requests.get(url, headers=headers, timeout=5.0)
            if res.status_code == 200:
                data = res.json().get("data", [])
                holdings = []
                for item in data:
                    qty = item.get("quantity", 0)
                    avg_p = item.get("average_price", 0.0)
                    ltp = item.get("last_price", avg_p)
                    pnl = item.get("pnl", (ltp - avg_p) * qty)
                    holdings.append({
                        "symbol": item.get("tradingsymbol", item.get("instrument_token", "")),
                        "company_name": item.get("company_name", ""),
                        "isin": item.get("isin", ""),
                        "quantity": qty,
                        "average_price": avg_p,
                        "last_price": ltp,
                        "pnl": round(pnl, 2),
                        "pnl_pct": round((pnl / (avg_p * qty)) * 100, 2) if (avg_p and qty) else 0.0,
                        "product": item.get("product", "CNC")
                    })
                return holdings
        except Exception as e:
            print(f"[Upstox.get_holdings error]: {e}")
        return []

    @classmethod
    def get_funds(cls, access_token: str, is_sandbox: bool = False) -> dict:
        """Fetches live Demat available margin, cash, and funds directly from Upstox."""
        if is_sandbox or not access_token:
            return {
                "equity": {
                    "available_margin": 100000.0,
                    "used_margin": 0.0,
                    "payin_amount": 0.0,
                    "span_margin": 0.0,
                    "adhoc_margin": 0.0,
                    "notional_cash": 0.0,
                },
                "commodity": {
                    "available_margin": 50000.0,
                    "used_margin": 0.0,
                }
            }

        url = f"{UPSTOX_API_BASE}/user/get-funds-and-margin"
        headers = {
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}"
        }
        try:
            res = requests.get(url, headers=headers, timeout=5.0)
            if res.status_code == 200:
                payload = res.json()
                return payload.get("data", {})
            return {"error": f"Upstox Funds Error (HTTP {res.status_code}): {res.text}"}
        except Exception as e:
            return {"error": str(e)}

    @classmethod
    def place_order(cls, access_token: str, symbol: str, quantity: int, side: str = "BUY",
                    order_type: str = "MARKET", price: float = 0.0, is_sandbox: bool = False) -> dict:
        """Places real order through Upstox or Sandbox."""
        if is_sandbox or access_token.startswith("sandbox_token"):
            order_id = f"UPSTOX-MOCK-{uuid.uuid4().hex[:10].upper()}"
            exec_price = price if (order_type == "LIMIT" and price > 0) else 2950.0
            return {
                "status": "SUCCESS",
                "order_id": order_id,
                "message": f"Sandbox Order executed successfully: {side} {quantity} {symbol} @ ₹{exec_price}",
                "execution_price": exec_price,
                "execution_time": datetime.now(timezone.utc).isoformat(),
                "is_sandbox": True
            }

        url = f"{UPSTOX_API_BASE}/order/place"
        headers = {
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        payload = {
            "quantity": int(quantity),
            "product": "D",  # Delivery (CNC)
            "validity": "DAY",
            "price": float(price) if order_type == "LIMIT" else 0.0,
            "tag": "FreeFinance",
            "instrument_token": f"NSE_EQ|{symbol}",
            "order_type": order_type.upper(),
            "transaction_type": side.upper(),
            "disclosed_quantity": 0,
            "trigger_price": 0.0,
            "is_amo": False
        }

        try:
            res = requests.post(url, headers=headers, json=payload, timeout=5.0)
            if res.status_code == 200:
                data = res.json().get("data", {})
                return {
                    "status": "SUCCESS",
                    "order_id": data.get("order_id"),
                    "message": "Order submitted to Upstox exchange gateway.",
                    "is_sandbox": False
                }
            return {
                "status": "REJECTED",
                "error": f"Upstox Rejection ({res.status_code}): {res.text}",
                "is_sandbox": False
            }
        except Exception as e:
            return {"status": "ERROR", "error": str(e), "is_sandbox": False}
