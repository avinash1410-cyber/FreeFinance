import re
from stock.models import Stock
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from account.models import Customer
from .knowledge_base import STATIC_KNOWLEDGE_DOCS


class RAGRetriever:
    """
    Retrieves relevant platform documentation, live market quotes,
    verified trader statistics, and user-specific portfolio state.
    """

    @classmethod
    def retrieve(cls, query: str, user=None):
        query_lower = query.lower()
        retrieved_sources = []
        context_chunks = []

        # 1. Match static knowledge docs
        for doc in STATIC_KNOWLEDGE_DOCS:
            if any(kw in query_lower for kw in doc["keywords"]):
                context_chunks.append(f"[{doc['topic']}]\n{doc['content']}")
                retrieved_sources.append(doc["topic"])

        # 1.5. Annual Report Vector Semantic Search
        company_slug = None
        if any(w in query_lower for w in ["reliance", "ril", "jio"]):
            company_slug = "reliance-industries"
        elif any(w in query_lower for w in ["tcs", "tata consultancy"]):
            company_slug = "tcs"
        elif any(w in query_lower for w in ["hdfc", "hdfc bank", "hdfcbank"]):
            company_slug = "hdfc-bank"
        elif any(w in query_lower for w in ["infosys", "infy"]):
            company_slug = "infosys"
        elif any(w in query_lower for w in ["icici", "icicibank"]):
            company_slug = "icici-bank"
        elif any(w in query_lower for w in ["sbi", "sbin", "state bank"]):
            company_slug = "state-bank-of-india"
        elif any(w in query_lower for w in ["airtel", "bharti"]):
            company_slug = "bharti-airtel"
        elif any(w in query_lower for w in ["l&t", "larsen", "toubro", " lt "]) or query_lower.startswith("lt ") or query_lower.endswith(" lt"):
            company_slug = "larsen-and-toubro"
        elif "itc" in query_lower:
            company_slug = "itc-limited"
        elif any(w in query_lower for w in ["adani", "adanient"]):
            company_slug = "adani-enterprises"
        elif any(w in query_lower for w in ["tata motors", "tatamotors"]):
            company_slug = "tata-motors"
        elif any(w in query_lower for w in ["zomato", "eternal", "blinkit"]):
            company_slug = "eternal-zomato"

        from .vector_search import AnnualReportVectorStore
        vector_store = AnnualReportVectorStore.get_instance()
        vector_matches = vector_store.search(query, top_k=3, company_slug=company_slug)
        if vector_matches:
            report_lines = []
            for vm in vector_matches:
                citation = vm["citation"]
                report_lines.append(f"• {citation}:\n\"{vm['text']}\"")
                retrieved_sources.append(citation)
            context_chunks.append("[Annual Report Filings & Strategic Disclosures]\n" + "\n\n".join(report_lines))

        # 2. Retrieve dynamic Stocks from Exchange
        from stock.exchange_client import ExchangeClient, extract_symbol
        quotes_map = ExchangeClient.get_all_quotes()

        stocks = list(Stock.objects.all())
        matched_stocks = []
        for s in stocks:
            s_name_lower = s.name.lower()
            sym = extract_symbol(s.name).lower()
            if s_name_lower in query_lower or sym in query_lower or any(w in query_lower for w in s_name_lower.split()):
                matched_stocks.append(s)

        if not matched_stocks and any(w in query_lower for w in ["stock", "stocks", "price", "market", "buy", "sell", "share"]):
            matched_stocks = stocks[:5]

        if matched_stocks:
            stock_lines = []
            for s in matched_stocks:
                sym = extract_symbol(s.name)
                q = quotes_map.get(sym)
                live_price = q["last_price"] if q else s.price
                change_str = f" ({q['p_change']:+.2f}%)" if q and "p_change" in q else ""
                stock_lines.append(f"• {s.name}: Live LTP ₹{live_price:,}{change_str}, Market Cap {s.market_cap or 'N/A'}")
            context_chunks.append("[Real-time Exchange Market Feed]\n" + "\n".join(stock_lines))
            retrieved_sources.append("Live Market Feed")

        # 3. Retrieve dynamic Traders
        traders = list(Trader.objects.all())
        matched_traders = []
        for t in traders:
            t_username = t.cust.user.username.lower() if t.cust and t.cust.user else ""
            if t_username and (t_username in query_lower or any(w in query_lower for w in t_username.split())):
                matched_traders.append(t)

        if not matched_traders and any(w in query_lower for w in ["trader", "traders", "manager", "portfolio manager", "top", "invest"]):
            matched_traders = traders[:4]

        if matched_traders:
            trader_lines = []
            for t in matched_traders:
                name = t.cust.user.username if t.cust and t.cust.user else f"Trader #{t.id}"
                balance = t.cust.balance if t.cust else 0
                reach = t.clients.count()
                trader_lines.append(f"• {name}: Managed Pool ₹{balance:,}, Active Clients: {reach} investors")
            context_chunks.append("[Verified Traders Registry]\n" + "\n".join(trader_lines))
            retrieved_sources.append("Verified Traders Index")

        # 4. Retrieve authenticated User & Trader Dossier Context
        if user and user.is_authenticated:
            from .profile_dossier import ProfileDossierBuilder
            dossier = ProfileDossierBuilder.build_unified_dossier(user)
            user_info = [f"• User Account: @{user.username} (Roles: {', '.join(dossier.get('roles', []))})"]

            inv = dossier.get("investor", {})
            if inv:
                summary = inv.get("portfolio_summary", {})
                user_info.append(f"• Liquid Wallet Balance: ₹{summary.get('liquid_cash', 0):,}")
                user_info.append(f"• Total Portfolio Net Worth: ₹{summary.get('total_net_worth', 0):,}")
                user_info.append(f"• Total Escrow Deployable Cash: ₹{summary.get('escrow_idle_cash', 0):,}")

                # Watchlists
                wls = inv.get("watchlists", [])
                if wls:
                    wl_summaries = [f"{w['name']} ({', '.join(s['symbol'] for s in w['stocks'][:3])})" for w in wls]
                    user_info.append(f"• Active Watchlists: {'; '.join(wl_summaries)}")

                # Hired Traders
                trs = inv.get("hired_traders", [])
                if trs:
                    tr_names = [f"@{t['trader_username']} (Allocated: ₹{t['allocated_principal']:,}, PnL: ₹{t['profit_loss']:,})" for t in trs]
                    user_info.append(f"• Hired Traders: {'; '.join(tr_names)}")

            trader_doc = dossier.get("trader", {})
            if trader_doc:
                kpis = trader_doc.get("desk_kpis", {})
                user_info.append(f"• Trader Desk AUM: ₹{kpis.get('total_aum', 0):,} across {kpis.get('active_clients_count', 0)} clients")
                user_info.append(f"• Total Performance Fees Earned: ₹{kpis.get('total_fees_earned', 0):,}")

            context_chunks.append("[User & Trader Dossier Context]\n" + "\n".join(user_info))
            retrieved_sources.append("Personal Profile Dossier")

        return "\n\n".join(context_chunks), list(dict.fromkeys(retrieved_sources))
