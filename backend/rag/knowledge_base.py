"""
Static knowledge base and document chunks for FreeFinance platform domain rules.
"""

STATIC_KNOWLEDGE_DOCS = [
    {
        "topic": "Platform Overview & Copy Trading",
        "keywords": ["freefinance", "about", "how it works", "platform", "social trading", "concept", "what is"],
        "content": (
            "FreeFinance is an advanced social fintech and delegated algorithmic trading platform. "
            "Investors can browse real-time stocks, execute self-directed spot trades, or hire verified "
            "professional portfolio traders to manage orders and capital on their behalf with 0% platform commission."
        )
    },
    {
        "topic": "Hiring Delegated Traders",
        "keywords": ["hire", "trader mode", "delegate", "commission", "manager", "fees", "release", "pro trader"],
        "content": (
            "You can hire vetted portfolio traders from the 'Top Traders' marketplace. "
            "When hired, the trader can execute spot market orders on your behalf using your allocated capital. "
            "You retain full visibility over active holdings, real-time P&L, execution logs, and can release traders at any time."
        )
    },
    {
        "topic": "Technical Charts & Indicators",
        "keywords": ["chart", "candlestick", "ema", "volume", "market depth", "tradingview", "groww", "zerodha", "graph", "ohlc"],
        "content": (
            "FreeFinance provides TradingView and Groww-style interactive charts including: "
            "1) Area/Mountain line charts for trend visualization, "
            "2) Japanese Candlestick charts with Open-High-Low-Close wicks, "
            "3) 20 EMA (Exponential Moving Average) trend overlay, "
            "4) Volume Profile histograms, and "
            "5) Live Market Depth (5 Best Bids vs 5 Best Asks with order book demand ratios)."
        )
    },
    {
        "topic": "Becoming a Trader (Trader Desk)",
        "keywords": ["become a trader", "earn", "trader desk", "manage clients", "upgrade"],
        "content": (
            "Any registered user can become a Strategy Manager by clicking 'Trader Mode' on the navigation bar. "
            "In Trader Desk (/Earn), you gain access to delegated investor portfolios, can execute multi-account trades, "
            "and track your real-time alpha generated across client accounts."
        )
    },
    {
        "topic": "Security & Multi-Factor Dual Login",
        "keywords": ["login", "phone", "email", "security", "credentials", "password", "authentication"],
        "content": (
            "FreeFinance supports flexible dual authentication allowing users to log in with either "
            "their registered Email address or Phone Number along with their password."
        )
    }
]

SUGGESTED_PROMPTS = [
    "What are Reliance capex plans in green energy and 5G?",
    "What does HDFC Bank annual report report on digital banking and wholesale loans?",
    "What are the risk factors and airport projects in Adani Enterprises?",
    "What are the top stocks to watch today?",
    "Who is the best verified trader to hire?",
    "What is my current portfolio valuation?"
]
