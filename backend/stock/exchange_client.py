import re
import requests
from django.conf import settings

EXCHANGE_BASE_URL = getattr(settings, 'EXCHANGE_SERVICE_URL', 'http://dummy-exchange:8080')


def extract_symbol(name: str) -> str:
    """Extracts ticker symbol from names like 'Reliance Industries (RELIANCE)' -> 'RELIANCE'."""
    if not name:
        return ""
    match = re.search(r'\(([^)]+)\)', name)
    if match:
        return match.group(1).strip().upper()
    return name.strip().upper()


class ExchangeClient:
    """Client for communicating with the Exchange Microservice."""

    @classmethod
    def get_market_status(cls):
        """Fetches current exchange trading status (is_open, session, message)."""
        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/exchange/status"
            res = requests.get(url, timeout=2.5)
            if res.status_code == 200:
                return res.json()
        except Exception as e:
            print(f"[ExchangeClient.get_market_status Error]: {e}")
        return {
            "exchange": "NSE",
            "is_open": False,
            "session": "CLOSED",
            "message": "Market Closed (Official NSE Close at 03:30 PM IST)."
        }

    @classmethod
    def get_all_quotes(cls):
        """Fetches batch L1 quotes from the exchange."""
        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/market/quotes"
            res = requests.get(url, timeout=2.5)
            if res.status_code == 200:
                data = res.json()
                quotes = data.get("quotes", [])
                return {q["symbol"].upper(): q for q in quotes}
        except Exception as e:
            print(f"[ExchangeClient.get_all_quotes Error]: {e}")
        return {}

    @classmethod
    def get_quote(cls, symbol: str):
        """Fetches real-time L1 quote for a single symbol."""
        sym = extract_symbol(symbol)
        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/market/quote/{sym}"
            res = requests.get(url, timeout=2.5)
            if res.status_code == 200:
                return res.json()
        except Exception as e:
            print(f"[ExchangeClient.get_quote Error for {sym}]: {e}")
        return None

    @classmethod
    def get_depth(cls, symbol: str):
        """Fetches L2 order book (5 best bids/asks) from the exchange."""
        sym = extract_symbol(symbol)
        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/market/depth/{sym}"
            res = requests.get(url, timeout=2.5)
            if res.status_code == 200:
                return res.json()
        except Exception as e:
            print(f"[ExchangeClient.get_depth Error for {sym}]: {e}")
        return None

    @classmethod
    def get_candles(cls, symbol: str, interval: str = "5m", count: int = 60):
        """Fetches historical/intraday OHLCV candlestick series."""
        sym = extract_symbol(symbol)
        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/market/candles/{sym}?interval={interval}&count={count}"
            res = requests.get(url, timeout=3.0)
            if res.status_code == 200:
                return res.json()
        except Exception as e:
            print(f"[ExchangeClient.get_candles Error for {sym}]: {e}")
        return []

    @classmethod
    def execute_order(cls, client_id: str, client_order_id: str, symbol: str, side: str, quantity: int, order_type: str = "MARKET", price: float = None):
        """Submits order to the continuous matching engine."""
        sym = extract_symbol(symbol)
        payload = {
            "client_id": str(client_id),
            "client_order_id": str(client_order_id),
            "symbol": sym,
            "side": side.upper(),
            "order_type": order_type.upper(),
            "quantity": int(quantity),
        }
        if price is not None:
            payload["price"] = float(price)

        try:
            url = f"{EXCHANGE_BASE_URL}/api/v1/orders/execute"
            res = requests.post(url, json=payload, timeout=3.5)
            if res.status_code == 200:
                return res.json()
            return {
                "status": "REJECTED",
                "rejection_reason": f"Exchange returned HTTP {res.status_code}: {res.text}"
            }
        except Exception as e:
            print(f"[ExchangeClient.execute_order Error]: {e}")
            return {
                "status": "REJECTED",
                "rejection_reason": f"Exchange connectivity error: {str(e)}"
            }
