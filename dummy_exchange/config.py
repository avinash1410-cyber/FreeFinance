import os

EXCHANGE_CODE = os.getenv("EXCHANGE_CODE", "NSE")
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8080"))
TICK_INTERVAL_SEC = float(os.getenv("TICK_INTERVAL_SEC", "1.0"))
EXCHANGE_PROVIDER_MODE = os.getenv("EXCHANGE_PROVIDER_MODE", "REAL_NSE").upper()

