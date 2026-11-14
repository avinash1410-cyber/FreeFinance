"""
Profile Dossier Engine for FreeFinance AI Copilot.
Assembles live user/trader relational state into a unified, NoSQL-ready JSON document,
and provides role-aware intelligent answers for personalized portfolio and desk questions.
"""
from typing import Dict, Any, List, Optional
from account.models import Customer
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from watchlist.models import Watchlist
from stock.models import Stock
from stock.exchange_client import extract_symbol


class ProfileDossierBuilder:
    """
    Builds structured, NoSQL-ready JSON dossiers for Investors and Traders.
    Aggregates:
    - User Info & Liquid Wallet
    - Direct Stock Holdings & Executed Orders
    - Watchlists & Favorite Stocks
    - Hired Traders, Escrow Balances & Profit Splits
    - Trader Desk KPIs, AUM, Client Rosters & Best Client Analytics
    """

    @classmethod
    def build_investor_dossier(cls, user, cust: Optional[Customer] = None) -> Dict[str, Any]:
        if not cust:
            cust = Customer.objects.filter(user=user).first()
        if not cust:
            return {}

        liquid_wallet = int(float(cust.balance or 0))

        # 1. Watchlists & Favorite Equities
        watchlists_data = []
        watchlists = Watchlist.objects.filter(cust=cust)
        for wl in watchlists:
            stocks_list = []
            for s in wl.stock.all():
                stocks_list.append({
                    "id": s.id,
                    "name": s.name,
                    "symbol": extract_symbol(s.name),
                    "price": s.price,
                    "market_cap": s.market_cap or "N/A"
                })
            watchlists_data.append({
                "watchlist_id": wl.id,
                "name": wl.name or "My Watchlist",
                "stocks_count": len(stocks_list),
                "stocks": stocks_list
            })

        # 2. Direct Stock Holdings
        orders = Order.objects.filter(cust=cust)
        holdings_map = {}
        for o in orders:
            if not o.stock:
                continue
            s_id = o.stock.id
            s_name = o.stock.name
            cur_price = o.stock.price or o.orderPrice or 100
            qty = o.quantity or 0
            if qty <= 0:
                continue
            cost_val = (o.orderPrice or cur_price) * qty
            cur_val = cur_price * qty

            if s_id not in holdings_map:
                holdings_map[s_id] = {
                    "stock_id": s_id,
                    "name": s_name,
                    "symbol": extract_symbol(s_name),
                    "total_quantity": 0,
                    "total_cost": 0,
                    "current_price": cur_price,
                    "current_valuation": 0,
                    "pnl": 0,
                    "pnl_pct": 0.0,
                    "delegated_by": o.buy.cust.user.username if o.buy and o.buy.cust and o.buy.cust.user else "Direct Trade"
                }
            holdings_map[s_id]["total_quantity"] += qty
            holdings_map[s_id]["total_cost"] += cost_val
            holdings_map[s_id]["current_valuation"] += cur_val

        holdings_list = []
        total_direct_holdings_val = 0
        total_direct_cost = 0
        for h in holdings_map.values():
            h["pnl"] = h["current_valuation"] - h["total_cost"]
            h["pnl_pct"] = round((h["pnl"] / h["total_cost"]) * 100, 2) if h["total_cost"] else 0.0
            total_direct_holdings_val += h["current_valuation"]
            total_direct_cost += h["total_cost"]
            holdings_list.append(h)

        # 3. Hired Traders & Segregated Escrows
        relationships = RelationShip.objects.filter(cust=cust, is_settled=False)
        hired_traders_data = []
        total_allocated_principal = 0
        total_escrow_cash_pool = 0
        total_trader_holdings_val = 0
        total_trader_current_val = 0
        best_trader = None
        max_trader_pnl = -float("inf")

        for rel in relationships:
            trader = rel.trader
            if not trader:
                continue
            t_username = trader.cust.user.username if trader.cust and trader.cust.user else f"Trader #{trader.id}"
            allocated = rel.allocated_capital or rel.invested or 0
            avail_cash = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)

            # Compute live value of orders held under this trader
            rel_orders = rel.orders.all()
            rel_holdings = sum((o.stock.price if o.stock else (o.orderPrice or 100)) * (o.quantity or 1) for o in rel_orders)
            current_val = rel_holdings + avail_cash
            pnl = current_val - allocated
            pnl_pct = round((pnl / allocated) * 100, 2) if allocated else 0.0

            total_allocated_principal += allocated
            total_escrow_cash_pool += avail_cash
            total_trader_holdings_val += rel_holdings
            total_trader_current_val += current_val

            trader_entry = {
                "trader_id": trader.id,
                "trader_username": t_username,
                "is_verified": trader.is_verified,
                "allocated_principal": allocated,
                "available_escrow_cash": avail_cash,
                "holdings_valuation": rel_holdings,
                "current_valuation": current_val,
                "profit_loss": pnl,
                "profit_loss_pct": pnl_pct,
                "performance_fee_pct": rel.performance_fee_pct or trader.performance_fee_pct or 15,
                "orders_count": rel_orders.count()
            }
            hired_traders_data.append(trader_entry)

            if pnl > max_trader_pnl:
                max_trader_pnl = pnl
                best_trader = trader_entry

        total_net_worth = liquid_wallet + total_escrow_cash_pool + total_direct_holdings_val
        total_unrealized_pnl = (total_direct_holdings_val - total_direct_cost) + (total_trader_current_val - total_allocated_principal)

        return {
            "user_type": "INVESTOR",
            "user_id": user.id,
            "username": user.username,
            "email": user.email or "N/A",
            "wallet": {
                "liquid_wallet_cash": liquid_wallet,
                "currency": "INR"
            },
            "portfolio_summary": {
                "total_net_worth": total_net_worth,
                "liquid_cash": liquid_wallet,
                "escrow_idle_cash": total_escrow_cash_pool,
                "total_cash_available": liquid_wallet + total_escrow_cash_pool,
                "direct_holdings_value": total_direct_holdings_val,
                "trader_managed_value": total_trader_current_val,
                "total_invested_capital": total_direct_cost + total_allocated_principal,
                "total_unrealized_pnl": total_unrealized_pnl,
                "best_performing_trader": best_trader
            },
            "watchlists": watchlists_data,
            "stock_holdings": holdings_list,
            "hired_traders": hired_traders_data
        }

    @classmethod
    def build_trader_dossier(cls, user, trader: Optional[Trader] = None) -> Dict[str, Any]:
        cust = Customer.objects.filter(user=user).first()
        if not trader and cust:
            trader = Trader.objects.filter(cust=cust).first()
        if not trader:
            return {}

        total_earnings = trader.total_earnings or 0
        fee_pct = trader.performance_fee_pct or 15

        relationships = RelationShip.objects.filter(trader=trader, is_settled=False)
        clients_data = []
        total_aum = 0
        total_client_idle_cash = 0
        best_client = None
        max_client_profit = -float("inf")
        largest_client = None
        max_client_allocated = -float("inf")
        most_idle_cash_client = None
        max_idle_cash = -float("inf")

        for rel in relationships:
            c = rel.cust
            if not c:
                continue
            c_username = c.user.username if c.user else f"Client #{c.id}"
            allocated = rel.allocated_capital or rel.invested or 100000
            avail_cash = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)

            rel_orders = rel.orders.all()
            rel_holdings = sum((o.stock.price if o.stock else (o.orderPrice or 100)) * (o.quantity or 1) for o in rel_orders)
            current_val = rel_holdings + avail_cash
            profit_gen = current_val - allocated
            profit_pct = round((profit_gen / allocated) * 100, 2) if allocated else 0.0

            total_aum += current_val
            total_client_idle_cash += avail_cash

            client_entry = {
                "client_id": c.id,
                "client_username": c_username,
                "allocated_capital": allocated,
                "available_cash": avail_cash,
                "holdings_valuation": rel_holdings,
                "current_valuation": current_val,
                "profit_generated": profit_gen,
                "profit_pct": profit_pct,
                "orders_count": rel_orders.count()
            }
            clients_data.append(client_entry)

            if profit_gen > max_client_profit:
                max_client_profit = profit_gen
                best_client = client_entry

            if allocated > max_client_allocated:
                max_client_allocated = allocated
                largest_client = client_entry

            if avail_cash > max_idle_cash:
                max_idle_cash = avail_cash
                most_idle_cash_client = client_entry

        return {
            "user_type": "TRADER",
            "trader_id": trader.id,
            "username": user.username,
            "is_verified": trader.is_verified,
            "upstox_ucc": trader.upstox_ucc or "N/A",
            "performance_fee_pct": fee_pct,
            "total_earnings_paid": total_earnings,
            "desk_kpis": {
                "total_aum": total_aum,
                "active_clients_count": len(clients_data),
                "total_deployable_cash": total_client_idle_cash,
                "total_fees_earned": total_earnings
            },
            "top_analytics": {
                "best_client_by_profit": best_client,
                "largest_client_by_aum": largest_client,
                "client_with_most_idle_cash": most_idle_cash_client
            },
            "client_roster": clients_data
        }

    @classmethod
    def build_unified_dossier(cls, user) -> Dict[str, Any]:
        """Builds combined Investor & Trader dossier snapshot."""
        if not user or not user.is_authenticated:
            return {"authenticated": False}

        cust = Customer.objects.filter(user=user).first()
        trader = Trader.objects.filter(cust=cust).first() if cust else None

        investor_doc = cls.build_investor_dossier(user, cust=cust) if cust else {}
        trader_doc = cls.build_trader_dossier(user, trader=trader) if trader else {}

        roles = []
        if investor_doc:
            roles.append("INVESTOR")
        if trader_doc:
            roles.append("TRADER")

        data = {
            "authenticated": True,
            "user_id": user.id,
            "username": user.username,
            "roles": roles,
            "investor": investor_doc,
            "trader": trader_doc
        }

        # Persist automatically to PostgreSQL JSONB document store
        try:
            from account.models import UserProfileDossier
            UserProfileDossier.objects.update_or_create(
                user=user,
                defaults={
                    "user_type": ", ".join(roles) if roles else "INVESTOR",
                    "dossier_data": data
                }
            )
        except Exception:
            pass

        return data


class ProfileDossierEngine:
    """
    Intelligently resolves natural language questions regarding the user's
    personal portfolio, watchlists, hired traders, or trader desk analytics.
    """

    @classmethod
    def resolve_profile_query(cls, query: str, user) -> Optional[Dict[str, Any]]:
        if not user or not user.is_authenticated:
            return {
                "success": True,
                "response": (
                    "🔒 **Authentication Required**: Please log in to your FreeFinance account to view "
                    "your personalized portfolio, live watchlists, and trading desk analytics."
                ),
                "sources": ["Authentication Service"],
                "route": "PROFILE_DOSSIER"
            }

        dossier = ProfileDossierBuilder.build_unified_dossier(user)
        q = query.lower()

        # Check if query is Trader Desk related
        is_trader_query = any(w in q for w in [
            "my client", "my clients", "best client", "top client", "most profit",
            "most profitable client", "aum", "managed capital", "total earnings",
            "fees earned", "my fee", "desk performance", "idle cash"
        ])

        if is_trader_query and dossier.get("trader"):
            return cls._handle_trader_query(q, dossier["trader"])

        # Otherwise handle Investor Portfolio / Watchlist query
        if dossier.get("investor"):
            return cls._handle_investor_query(q, dossier["investor"])

        # Fallback if profile is empty
        return {
            "success": True,
            "response": f"👋 Hello @{user.username}! Your investor profile does not have any active holdings, watchlists, or hired traders yet.",
            "sources": ["Personal Profile Dossier"],
            "route": "PROFILE_DOSSIER"
        }

    @classmethod
    def _handle_investor_query(cls, q: str, inv: Dict[str, Any]) -> Dict[str, Any]:
        username = inv.get("username", "Investor")
        summary = inv.get("portfolio_summary", {})
        wallet = inv.get("wallet", {})
        watchlists = inv.get("watchlists", [])
        holdings = inv.get("stock_holdings", [])
        traders = inv.get("hired_traders", [])

        # 1. Watchlists & Favorites
        if any(w in q for w in ["watchlist", "watchlists", "favorites", "favourite", "favorite"]):
            if not watchlists:
                return {
                    "success": True,
                    "response": f"### 📋 Watchlists & Favorites: **@{username}**\n\nYou have not created any custom watchlists or added favorite equities yet. You can create one under the [Watchlists](/watchlist) tab.",
                    "sources": ["Investor Watchlists"],
                    "route": "PROFILE_DOSSIER"
                }

            lines = [f"### 📋 Watchlists & Favorites: **@{username}**\n"]
            for wl in watchlists:
                lines.append(f"#### 📌 Watchlist: **{wl['name']}** ({wl['stocks_count']} Equities)")
                if wl["stocks"]:
                    lines.append("| Ticker | Company Name | Market Price | Market Cap |")
                    lines.append("| :--- | :--- | :--- | :--- |")
                    for s in wl["stocks"]:
                        lines.append(f"| **{s['symbol']}** | {s['name']} | ₹{s['price']:,} | {s['market_cap']} |")
                    lines.append("")
                else:
                    lines.append("_No stocks added to this watchlist yet._\n")

            return {
                "success": True,
                "response": "\n".join(lines),
                "sources": ["Investor Watchlists"],
                "route": "PROFILE_DOSSIER"
            }

        # 2. Hired Traders & Escrows
        if any(w in q for w in ["hired trader", "hired traders", "trader i hired", "traders i hired", "best trader", "who made me the most"]):
            if not traders:
                return {
                    "success": True,
                    "response": f"### 🤝 Hired Portfolio Traders: **@{username}**\n\nYou currently have no active delegated traders hired. You can browse vetted quantitative traders on the [Traders Marketplace](/traders).",
                    "sources": ["Hired Delegated Traders"],
                    "route": "PROFILE_DOSSIER"
                }

            best = summary.get("best_performing_trader")
            best_str = f"\n\n🏆 **Top Performing Trader**: **@{best['trader_username']}** generating **+₹{best['profit_loss']:,} (+{best['profit_loss_pct']}%)** net return." if best else ""

            lines = [f"### 🤝 Hired Portfolio Traders & Segregated Escrows: **@{username}**\n"]
            lines.append("| Trader | Status | Locked Principal | Available Cash | Current Value | Net PnL | Fee Split |")
            lines.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")
            for t in traders:
                status_tag = "✅ Verified" if t["is_verified"] else "⏳ Unverified"
                pnl_str = f"+₹{t['profit_loss']:,} (+{t['profit_loss_pct']}%)" if t['profit_loss'] >= 0 else f"-₹{abs(t['profit_loss']):,} ({t['profit_loss_pct']}%)"
                lines.append(
                    f"| **@{t['trader_username']}** | {status_tag} | ₹{t['allocated_principal']:,} | "
                    f"₹{t['available_escrow_cash']:,} | ₹{t['current_valuation']:,} | **{pnl_str}** | {t['performance_fee_pct']}% |"
                )

            lines.append(best_str)
            return {
                "success": True,
                "response": "\n".join(lines),
                "sources": ["Hired Delegated Traders", "Personal Portfolio State"],
                "route": "PROFILE_DOSSIER"
            }

        # 3. Stock Holdings & Orders
        if any(w in q for w in ["holding", "holdings", "my stocks", "shares i own", "open positions"]):
            if not holdings:
                return {
                    "success": True,
                    "response": f"### 📊 Active Stock Holdings: **@{username}**\n\nYou do not hold any active spot equity positions right now. Browse market stocks at [Market Equities](/stocks) to execute your first trade.",
                    "sources": ["Personal Portfolio State"],
                    "route": "PROFILE_DOSSIER"
                }

            lines = [f"### 📊 Active Stock Holdings: **@{username}**\n"]
            lines.append("| Stock | Symbol | Shares | Total Cost | Current Value | Unrealized PnL | Managed By |")
            lines.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")
            for h in holdings:
                pnl_str = f"+₹{h['pnl']:,} (+{h['pnl_pct']}%)" if h['pnl'] >= 0 else f"-₹{abs(h['pnl']):,} ({h['pnl_pct']}%)"
                lines.append(
                    f"| **{h['name']}** | {h['symbol']} | {h['total_quantity']} | ₹{h['total_cost']:,} | "
                    f"₹{h['current_valuation']:,} | **{pnl_str}** | {h['delegated_by']} |"
                )

            return {
                "success": True,
                "response": "\n".join(lines),
                "sources": ["Personal Portfolio State"],
                "route": "PROFILE_DOSSIER"
            }

        # 4. Cash, Wallet & Total Portfolio Valuation (Default Profile Overview)
        net_worth = summary.get("total_net_worth", 0)
        liquid_cash = summary.get("liquid_cash", 0)
        escrow_cash = summary.get("escrow_idle_cash", 0)
        direct_val = summary.get("direct_holdings_value", 0)
        trader_val = summary.get("trader_managed_value", 0)
        pnl = summary.get("total_unrealized_pnl", 0)
        pnl_str = f"+₹{pnl:,}" if pnl >= 0 else f"-₹{abs(pnl):,}"

        res = (
            f"### 💼 Unified Investor Portfolio: **@{username}**\n\n"
            f"| Asset Class / Account | Valuation (INR) | Allocation % |\n"
            f"| :--- | :--- | :--- |\n"
            f"| **Liquid Wallet Balance** | ₹{liquid_cash:,} | {round((liquid_cash / net_worth)*100, 1) if net_worth else 0}% |\n"
            f"| **Escrow Cash Pool** | ₹{escrow_cash:,} | {round((escrow_cash / net_worth)*100, 1) if net_worth else 0}% |\n"
            f"| **Direct Stock Holdings** | ₹{direct_val:,} | {round((direct_val / net_worth)*100, 1) if net_worth else 0}% |\n"
            f"| **Trader Delegated Assets** | ₹{trader_val:,} | {round((trader_val / net_worth)*100, 1) if net_worth else 0}% |\n"
            f"| **Total Portfolio Net Worth** | **₹{net_worth:,}** | **100.0%** |\n\n"
            f"**Key Account Metrics**:\n"
            f"- **Total Free Liquid Cash**: `₹{liquid_cash + escrow_cash:,}` (Wallet + Escrows)\n"
            f"- **Cumulative Unrealized Return**: `**{pnl_str}**`\n"
            f"- **Active Watchlists**: `{len(watchlists)}` registered\n"
            f"- **Active Delegated Traders**: `{len(traders)}` managers\n"
        )
        return {
            "success": True,
            "response": res,
            "sources": ["Personal Profile Dossier", "Live Order Ledger"],
            "route": "PROFILE_DOSSIER"
        }

    @classmethod
    def _handle_trader_query(cls, q: str, trader_doc: Dict[str, Any]) -> Dict[str, Any]:
        username = trader_doc.get("username", "Trader")
        kpis = trader_doc.get("desk_kpis", {})
        top = trader_doc.get("top_analytics", {})
        clients = trader_doc.get("client_roster", [])

        # 1. Best Client Query
        if any(w in q for w in ["best client", "top client", "most profit", "highest profit", "who made me the most"]):
            best = top.get("best_client_by_profit")
            if not best:
                return {
                    "success": True,
                    "response": f"### 🏆 Trading Desk Intelligence: **@{username}**\n\nYou currently have no active clients delegated to your desk.",
                    "sources": ["Trader Desk Analytics"],
                    "route": "PROFILE_DOSSIER"
                }

            profit_val = best["profit_generated"]
            profit_str = f"+₹{profit_val:,} (+{best['profit_pct']}%)" if profit_val >= 0 else f"-₹{abs(profit_val):,} ({best['profit_pct']}%)"

            res = (
                f"### 🏆 Top Performing Client: **@{best['client_username']}**\n\n"
                f"- **Client Account**: `@{best['client_username']}` (ID #{best['client_id']})\n"
                f"- **Capital Allocated**: `₹{best['allocated_capital']:,}`\n"
                f"- **Current Portfolio Value**: `₹{best['current_valuation']:,}`\n"
                f"- **Net Profit Generated**: **`{profit_str}`**\n"
                f"- **Available Escrow Cash**: `₹{best['available_cash']:,}`\n"
                f"- **Orders Executed**: `{best['orders_count']}` trades\n\n"
                f"Your performance fee of **{trader_doc.get('performance_fee_pct', 15)}%** applies on settlement."
            )
            return {
                "success": True,
                "response": res,
                "sources": ["Trader Desk Analytics"],
                "route": "PROFILE_DOSSIER"
            }

        # 2. Idle Cash Query
        if any(w in q for w in ["idle cash", "most cash", "deploy", "available cash"]):
            most_cash = top.get("client_with_most_idle_cash")
            if not most_cash:
                return {
                    "success": True,
                    "response": f"No active client cash pools found.",
                    "sources": ["Trader Desk Analytics"],
                    "route": "PROFILE_DOSSIER"
                }

            return {
                "success": True,
                "response": (
                    f"### 💵 Deployable Escrow Capital\n\n"
                    f"Client **@{most_cash['client_username']}** has the highest unallocated cash reserve with "
                    f"**₹{most_cash['available_cash']:,}** ready for trade execution."
                ),
                "sources": ["Trader Desk Analytics"],
                "route": "PROFILE_DOSSIER"
            }

        # 3. Desk Performance & Client Roster Overview
        lines = [f"### 📈 Trading Desk Overview: **@{username}**\n"]
        lines.append(f"- **Total Assets Under Management (AUM)**: `₹{kpis.get('total_aum', 0):,}`")
        lines.append(f"- **Total Deployable Escrow Cash**: `₹{kpis.get('total_deployable_cash', 0):,}`")
        lines.append(f"- **Active Investor Accounts**: `{kpis.get('active_clients_count', 0)}` clients")
        lines.append(f"- **Accumulated Performance Fees Earned**: `₹{kpis.get('total_fees_earned', 0):,}`\n")

        if clients:
            lines.append("#### 👥 Delegated Client Roster:")
            lines.append("| Client | Principal Allocated | Available Cash | Current Value | Profit Generated |")
            lines.append("| :--- | :--- | :--- | :--- | :--- |")
            for c in clients:
                p_str = f"+₹{c['profit_generated']:,} (+{c['profit_pct']}%)" if c['profit_generated'] >= 0 else f"-₹{abs(c['profit_generated']):,} ({c['profit_pct']}%)"
                lines.append(f"| **@{c['client_username']}** | ₹{c['allocated_capital']:,} | ₹{c['available_cash']:,} | ₹{c['current_valuation']:,} | **{p_str}** |")

        return {
            "success": True,
            "response": "\n".join(lines),
            "sources": ["Trader Desk Analytics", "Verified Traders Registry"],
            "route": "PROFILE_DOSSIER"
        }
