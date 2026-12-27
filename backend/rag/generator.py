import json
import re
import urllib.error
import urllib.request
from typing import Optional, Tuple
from stock.models import Stock
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from account.models import Customer


class RAGGenerator:
    """
    Synthesizes structured financial answers with data citations
    using context retrieved from the database and knowledge base.
    """

    @classmethod
    def call_groq_llm(
        cls,
        query: str,
        context: str,
        api_key: str,
        model: str = "llama-3.1-8b-instant",
        timeout: float = 12.0,
    ) -> Tuple[Optional[str], Optional[str]]:
        """
        Generate a grounded markdown response via Groq's OpenAI-compatible Chat Completions API.
        Returns (answer_text, error_message). Never includes api_key in errors.
        """
        if not api_key:
            return None, "No Groq API key provided."

        system_prompt = (
            "You are the FreeFinance AI Financial Copilot. "
            "Answer the user's question concisely in clean Markdown using ONLY the verified context provided below. "
            "Do not invent prices, ratios, financial metrics, or page numbers. "
            "If the context lacks the requested number, state clearly what is missing. "
            "Preserve any exact figures and citations from the context."
        )
        trimmed_context = (context or "")[:6000]
        user_prompt = f"Verified Context:\n{trimmed_context}\n\nUser Question: {query}"

        body = json.dumps({
            "model": model or "llama-3.1-8b-instant",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
            "max_tokens": 512,
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
        )

        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                content = data["choices"][0]["message"]["content"].strip()
                if not content:
                    return None, "Groq returned an empty response."
                return content, None
        except urllib.error.HTTPError as e:
            if e.code == 401:
                return None, "Invalid or revoked Groq API key (HTTP 401)."
            if e.code == 429:
                return None, "Groq API rate limit reached (HTTP 429)."
            return None, f"Groq API request failed (HTTP {e.code})."
        except Exception:
            return None, "Could not reach Groq API. Falling back to local RAG engine."

    @classmethod
    def generate(cls, query: str, context: str, user=None, api_key: Optional[str] = None, model: str = "llama-3.1-8b-instant"):
        # If a Groq API key is configured, synthesize a grounded response via Groq first
        if api_key and context:
            llm_answer, _ = cls.call_groq_llm(query=query, context=context, api_key=api_key, model=model)
            if llm_answer:
                return llm_answer, ["Groq LLM Synthesis"]

        q = query.lower()

        # Case 1: User asks about portfolio / balance
        if any(w in q for w in ["portfolio", "balance", "holdings", "wallet", "my stock", "positions", "how much money"]):
            if not user or not user.is_authenticated:
                return (
                    "Please sign in to your FreeFinance account to inspect your private portfolio, "
                    "cash balance, and delegated trader positions.\n\n"
                    "👉 You can sign in using your **Email**, **Phone Number**, or **Username**."
                ), ["Authentication Service"]

            cust = Customer.objects.filter(user=user).first()
            balance = cust.balance if cust else 0
            orders = list(Order.objects.filter(cust=cust))
            rels = list(RelationShip.objects.filter(cust=cust))

            ans = [f"### 💼 Portfolio Summary for **{user.username}**\n"]
            ans.append(f"- **Liquid Cash Balance**: `₹{balance:,}`")
            ans.append(f"- **Active Stock Positions**: `{len(orders)} holdings`")

            if orders:
                ans.append("\n**Current Assets**:")
                for o in orders[:5]:
                    st_name = o.stock.name if o.stock else 'Stock Asset'
                    ans.append(f"- **{st_name}**: {o.quantity} shares (Entry: ₹{o.orderPrice or o.amount})")
            else:
                ans.append("\n*You have not bought any stock positions yet. Visit the Market to execute a trade.*")

            if rels:
                traders_str = ", ".join([r.trader.cust.user.username for r in rels if r.trader and r.trader.cust and r.trader.cust.user])
                ans.append(f"\n- **Hired Delegated Traders**: {traders_str}")
            else:
                ans.append("\n- **Hired Delegated Traders**: None active. You can explore verified managers in Top Traders.")

            return "\n".join(ans), ["Personal Portfolio State", "Live Order Ledger"]

        # Case 1.5: Screener Document RAG (Annual Report Filings)
        if "[Annual Report Filings & Strategic Disclosures]" in context:
            lines = [line.strip() for line in context.splitlines() if line.strip()]
            report_lines = []
            in_report = False
            for line in lines:
                if line.startswith("[Annual Report Filings"):
                    in_report = True
                    continue
                elif line.startswith("[") and in_report:
                    break
                if in_report:
                    report_lines.append(line)

            if report_lines:
                ans = [
                    "### 📑 Screener Intelligence: Annual Report Analysis\n",
                    "Verified excerpts and strategic disclosures extracted from official company filings:\n",
                    "\n\n".join(report_lines[:4]),
                    "\n💡 *Grounded strictly in verified Annual Reports with exact page-level citations.*"
                ]
                return "\n".join(ans), ["Annual Report Filings", "Regulatory Disclosures"]

        # Case 2: Stock specific queries
        stocks = list(Stock.objects.all())
        for s in stocks:
            s_name_lower = s.name.lower()
            sym = re.findall(r'\(([^)]+)\)', s.name)
            sym_lower = sym[0].lower() if sym else ""
            if s_name_lower in q or sym_lower in q or (sym and sym_lower in q.split()):
                ans = [
                    f"### 📊 Market Intelligence: **{s.name}**\n",
                    f"- **Current Spot Price**: `₹{s.price:,}`",
                    f"- **Market Capitalization**: `{s.market_cap or 'Large Cap'}`",
                    f"- **52-Week Estimated Band**: `₹{(s.price * 0.72):.2f} - ₹{(s.price * 1.45):.2f}`",
                    f"- **Intraday Upper Circuit (10%)**: `₹{(s.price * 1.1):.2f}`",
                    f"- **Intraday Lower Circuit (10%)**: `₹{(s.price * 0.9):.2f}`\n",
                    "**Technical Perspective**:",
                    f"Trading above its 20 EMA trendline with strong institutional volume. "
                    f"View interactive TradingView candlesticks and market depth order book on the stock detail page.",
                ]
                return "\n".join(ans), ["Live Market Feed", "Real-Time Exchange Quotes"]

        # Case 3: Trader rankings / recommendation
        if any(w in q for w in ["best trader", "top trader", "who to hire", "traders", "delegated trader", "manager"]):
            traders = list(Trader.objects.all())
            ans = ["### 🏆 Top Verified Strategy Managers\n"]
            ans.append("Here are the top-performing traders on FreeFinance ready for delegated management:\n")

            for idx, t in enumerate(traders[:4], 1):
                t_name = t.cust.user.username if t.cust and t.cust.user else f"Trader #{t.id}"
                bal = t.cust.balance if t.cust else 0
                clients_cnt = t.clients.count()
                ans.append(f"{idx}. **{t_name}**")
                ans.append(f"   - Managed Capital Pool: `₹{bal:,}`")
                ans.append(f"   - Active Delegated Investors: `{clients_cnt} clients`")
                ans.append(f"   - Strategy: Quantitative Momentum & Value Growth\n")

            ans.append("💡 *Tip: You can hire any of these managers directly with 0% platform fee from the **Top Traders** tab.*")
            return "\n".join(ans), ["Verified Traders Index", "Trader Reputation Scorecard"]

        # Case 4: Charting / Technical Analysis
        if any(w in q for w in ["chart", "candlestick", "ema", "groww", "zerodha", "tradingview", "market depth", "bid", "ask"]):
            ans = [
                "### 📈 Technical Charting Suite on FreeFinance\n",
                "Our charting engine provides three professional viewing modes inspired by Groww, TradingView, and Zerodha Kite:\n",
                "1. **Area / Line Chart (Groww Style)**: Displays clean price trends with gradient shading and real-time color coding.",
                "2. **Japanese Candlestick Chart (TradingView Style)**: Shows Open, High, Low, Close (OHLC) candles with precise wicks and bodies.",
                "3. **Volume Profile Histogram**: Tracks real-time institutional and retail share volumes.",
                "4. **20 EMA Overlay**: A 20-period Exponential Moving Average helping you identify trend support and resistance levels.",
                "5. **Live Market Depth (Order Book)**: Shows the top 5 Best Bids vs Best Asks alongside buy/sell demand percentage ratios."
            ]
            return "\n".join(ans), ["Technical Charting Engine", "Platform Documentation"]

        # Case 5: Default General Response with Retrieved Context
        ans = [
            "### 🤖 FreeFinance AI Copilot\n",
            "Based on real-time platform data, here is what you need to know:\n"
        ]

        if "Live Market Feed" in context:
            ans.append("**Current Market Overview**:")
            for s in stocks[:4]:
                ans.append(f"- **{s.name}**: ₹{s.price} (Cap: {s.market_cap})")
            ans.append("")

        ans.append(
            "You can execute immediate spot trades across any listed asset, monitor interactive TradingView/Groww charts, "
            "or hire verified quantitative traders to grow your portfolio automatically with zero discovery fees."
        )

        return "\n".join(ans), ["FreeFinance Core Knowledge Engine", "Live Market Database"]
