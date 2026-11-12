"""Assistant-owned symbol context; contains identity only, never prices."""

INSTRUMENTS = {
    "AAPL": {"name": "Apple Inc.", "aliases": ["apple"]},
    "MSFT": {"name": "Microsoft Corporation", "aliases": ["microsoft"]},
    "NVDA": {"name": "NVIDIA Corporation", "aliases": ["nvidia"]},
    "TSLA": {"name": "Tesla Inc.", "aliases": ["tesla"]},
    "JPM": {"name": "JPMorgan Chase", "aliases": ["jpmorgan", "jp morgan"]},
    "RELIANCE": {"name": "Reliance Industries", "aliases": ["reliance"]},
    "TCS": {"name": "Tata Consultancy Services", "aliases": ["tcs", "tata consultancy"]},
    "HDFCBANK": {"name": "HDFC Bank", "aliases": ["hdfc bank"]},
}


def normalize_symbol(value):
    symbol = str(value or "").strip().upper()
    return symbol if symbol in INSTRUMENTS else None

