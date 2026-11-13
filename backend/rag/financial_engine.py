"""
Screener Quantitative Financial Engine.
Performs deterministic SQL aggregations, financial ratio calculations,
peer comparisons, and Screener-style markdown tabular formatting for listed companies.
"""
import re
from decimal import Decimal
from typing import Dict, List, Optional, Any
from stock.models import Stock, StockFinancialStatement


STOCK_ALIASES = {
    # Reliance
    "reliance": "RELIANCE",
    "ril": "RELIANCE",
    "jio": "RELIANCE",
    # TCS
    "tcs": "TCS",
    "tata consultancy": "TCS",
    "tata consultancy services": "TCS",
    # HDFC Bank
    "hdfc": "HDFCBANK",
    "hdfc bank": "HDFCBANK",
    "hdfcbank": "HDFCBANK",
    # Infosys
    "infosys": "INFY",
    "infy": "INFY",
    # ICICI Bank
    "icici": "ICICIBANK",
    "icici bank": "ICICIBANK",
    "icicibank": "ICICIBANK",
    # SBI
    "sbi": "SBIN",
    "sbin": "SBIN",
    "state bank": "SBIN",
    "state bank of india": "SBIN",
    # Bharti Airtel
    "airtel": "BHARTIARTL",
    "bharti airtel": "BHARTIARTL",
    "bharti": "BHARTIARTL",
    "bhartiartl": "BHARTIARTL",
    # L&T
    "lt": "LT",
    "l&t": "LT",
    "larsen": "LT",
    "larsen & toubro": "LT",
    "larsen and toubro": "LT",
    # ITC
    "itc": "ITC",
    "itc limited": "ITC",
    # Adani
    "adani": "ADANIENT",
    "adani enterprises": "ADANIENT",
    "adanient": "ADANIENT",
    # Tata Motors
    "tata motors": "TATAMOTORS",
    "tatamotors": "TATAMOTORS",
    # Zomato / Eternal
    "zomato": "ETERNAL",
    "eternal": "ETERNAL",
    "eternal limited": "ETERNAL",
    "blinkit": "ETERNAL",
}

SECTORS = {
    "IT Services": ["TCS", "INFY"],
    "Banking & Finance": ["HDFCBANK", "ICICIBANK", "SBIN"],
    "Infrastructure & Conglomerate": ["RELIANCE", "LT", "ADANIENT"],
    "Automotive": ["TATAMOTORS"],
    "FMCG & Consumer": ["ITC"],
    "Consumer Tech & Logistics": ["ETERNAL"],
    "Telecommunications": ["BHARTIARTL"],
}


class ScreenerFinancialEngine:
    @classmethod
    def find_stock(cls, query: str) -> Optional[Stock]:
        q = query.lower().strip()

        # 1. Match via explicit alias map
        # Sort keys longest first so "tata motors" matches before "tata"
        sorted_aliases = sorted(STOCK_ALIASES.items(), key=lambda x: len(x[0]), reverse=True)
        for alias, symbol in sorted_aliases:
            # Check whole word match or regex boundary
            pattern = rf"\b{re.escape(alias)}\b"
            if re.search(pattern, q):
                stock = Stock.objects.filter(name__icontains=f"({symbol})").first()
                if stock:
                    return stock

        # 2. Match via ticker symbol in stock name
        stocks = list(Stock.objects.all())
        for s in stocks:
            sym_match = re.findall(r'\(([^)]+)\)', s.name)
            if sym_match:
                sym_lower = sym_match[0].lower()
                if re.search(rf"\b{re.escape(sym_lower)}\b", q):
                    return s

        # 3. Match via stock name prefix
        for s in stocks:
            s_name = s.name.lower()
            main_name = s_name.split('(')[0].strip()
            if main_name and main_name in q:
                return s

        return None

    @classmethod
    def find_sector_for_stock(cls, symbol: str) -> Optional[str]:
        for sector_name, symbols in SECTORS.items():
            if symbol in symbols:
                return sector_name
        return None

    @classmethod
    def generate_peer_comparison(cls, query: str) -> Optional[Dict[str, Any]]:
        """
        Generates Screener-style Peer Comparison Table.
        Triggered when query mentions peers, sector, or comparison.
        """
        q = query.lower()
        target_sector = None
        target_symbols: List[str] = []

        # Check if user mentioned sector directly
        if any(w in q for w in ["it", "tech", "software"]):
            target_sector = "IT Services"
        elif any(w in q for w in ["bank", "banking", "finance", "lender"]):
            target_sector = "Banking & Finance"
        elif any(w in q for w in ["infra", "infrastructure", "conglomerate", "energy"]):
            target_sector = "Infrastructure & Conglomerate"
        elif any(w in q for w in ["auto", "car", "vehicle", "ev"]):
            target_sector = "Automotive"

        # Check if user asked for peers of a specific stock (e.g. "Peers of TCS", "SBI peers")
        detected_stock = cls.find_stock(query)
        if detected_stock:
            sym_match = re.findall(r'\(([^)]+)\)', detected_stock.name)
            sym = sym_match[0] if sym_match else ""
            sector_from_stock = cls.find_sector_for_stock(sym)
            if sector_from_stock:
                target_sector = sector_from_stock

        if not target_sector and any(w in q for w in ["peer", "peers", "compare all", "sector"]):
            # Default to largest sector: Banking or IT
            target_sector = "Banking & Finance"

        if not target_sector:
            return None

        target_symbols = SECTORS.get(target_sector, [])
        if not target_symbols:
            return None

        # Fetch latest quarterly data for each peer
        rows = []
        headers = ["Company", "CMP (₹)", "Qtr Sales (₹ Cr)", "Qtr NP (₹ Cr)", "OPM %", "ROCE %", "Debt (₹ Cr)"]

        for sym in target_symbols:
            stk = Stock.objects.filter(name__icontains=f"({sym})").first()
            if not stk:
                continue

            latest_q = StockFinancialStatement.objects.filter(
                stock=stk, period_type='QUARTERLY'
            ).order_by('-period_date').first()

            if not latest_q:
                continue

            cmp_val = f"₹{stk.price:,}"
            sales_val = f"₹{latest_q.sales:,.0f}"
            np_val = f"₹{latest_q.net_profit:,.0f}"
            opm_val = f"{latest_q.opm_percent}%"
            roce_val = f"{latest_q.roce_percent}%" if latest_q.roce_percent else "N/A"
            debt_val = f"₹{latest_q.borrowings:,.0f}" if latest_q.borrowings else "₹0"

            clean_name = stk.name.split('(')[0].strip()
            rows.append(f"| **{clean_name} ({sym})** | {cmp_val} | {sales_val} | {np_val} | {opm_val} | {roce_val} | {debt_val} |")

        if not rows:
            return None

        table_md = (
            f"| {' | '.join(headers)} |\n"
            f"| {' | '.join(['---'] * len(headers))} |\n"
            + "\n".join(rows)
        )

        output = (
            f"### 🏢 Screener Peer Comparison: **{target_sector}**\n\n"
            f"{table_md}\n\n"
            f"**Sector Strategic Analysis**:\n"
            f"- **Sector Universe**: Standardized across {len(rows)} core industry players.\n"
            f"- **Metrics Base**: Latest audited regulatory quarterly filings (Dec 2024 / Mar 2025).\n"
            f"- **Calculated Factors**: Margin efficiency (OPM %), Capital efficiency (ROCE %), and leverage (Debt).\n\n"
            f"💡 *Extracted dynamically from Screener standardized regulatory filings.*"
        )

        return {
            "success": True,
            "response": output,
            "table_md": table_md,
            "sources": [f"Screener Peer Registry ({target_sector})", "Quarterly Exchange Filings"]
        }

    @classmethod
    def query_financials(cls, stock: Stock, query: str) -> Dict[str, Any]:
        q = query.lower()
        statements = list(StockFinancialStatement.objects.filter(stock=stock).order_by('-period_date'))

        if not statements:
            return {
                "success": False,
                "message": f"No structured financial statements recorded for {stock.name} yet."
            }

        # Check if user asked for Annual or Quarterly
        quarterly = [s for s in statements if s.period_type == 'QUARTERLY']
        annual = [s for s in statements if s.period_type == 'ANNUAL']

        target_records = quarterly if quarterly else statements
        if "annual" in q or "yearly" in q or "fy" in q:
            target_records = annual if annual else quarterly

        # Extract number of quarters or months
        limit = 4
        match_q = re.search(r'last\s+(\d+)\s*(?:q|quarter)', q)
        match_m = re.search(r'last\s+(\d+)\s*(?:month|m)', q)
        if match_q:
            limit = int(match_q.group(1))
        elif match_m:
            months = int(match_m.group(1))
            limit = max(1, round(months / 3))

        selected = target_records[:limit]
        # Reverse to chronological order (oldest to newest)
        chrono = list(reversed(selected))

        # Check for specific calculative requests
        total_sales = sum(s.sales for s in chrono)
        total_profit = sum(s.net_profit for s in chrono)
        avg_opm = (sum(s.opm_percent for s in chrono) / len(chrono)) if chrono else Decimal(0)

        # Build Screener-style Markdown Table
        headers = ["Period", "Sales (₹ Cr)", "Expenses", "Oper. Profit", "OPM %", "Net Profit", "EPS"]
        rows = []
        for s in chrono:
            rows.append(
                f"| **{s.period}** | ₹{s.sales:,.0f} | ₹{s.expenses:,.0f} | ₹{s.operating_profit:,.0f} | {s.opm_percent}% | ₹{s.net_profit:,.0f} | ₹{s.eps:.2f} |"
            )

        table_md = (
            f"| {' | '.join(headers)} |\n"
            f"| {' | '.join(['---'] * len(headers))} |\n"
            + "\n".join(rows)
        )

        calc_summary = []

        if len(chrono) >= 2:
            first_s = chrono[0]
            last_s = chrono[-1]
            growth_sales = ((last_s.sales - first_s.sales) / first_s.sales) * 100
            growth_profit = ((last_s.net_profit - first_s.net_profit) / first_s.net_profit) * 100
            calc_summary.append(f"- **Period Horizon**: {first_s.period} to {last_s.period} ({len(chrono)} Quarters)")
            calc_summary.append(f"- **Cumulative Revenue**: `₹{total_sales:,.0f} Cr`")
            calc_summary.append(f"- **Cumulative Net Profit**: `₹{total_profit:,.0f} Cr`")
            calc_summary.append(f"- **Average Operating Margin (OPM)**: `{avg_opm:.2f}%`")
            calc_summary.append(f"- **Topline Growth ({first_s.period} → {last_s.period})**: `{growth_sales:+.2f}%`")
            calc_summary.append(f"- **Bottomline Growth ({first_s.period} → {last_s.period})**: `{growth_profit:+.2f}%`")
        else:
            calc_summary.append(f"- **Revenue**: `₹{total_sales:,.0f} Cr`")
            calc_summary.append(f"- **Net Profit**: `₹{total_profit:,.0f} Cr`")
            calc_summary.append(f"- **Operating Margin**: `{avg_opm:.2f}%`")

        latest = chrono[-1] if chrono else None
        if latest and latest.borrowings is not None:
            calc_summary.append(f"- **Total Borrowings (Debt)**: `₹{latest.borrowings:,.0f} Cr`")
        if latest and latest.roce_percent is not None:
            calc_summary.append(f"- **Return on Capital Employed (ROCE)**: `{latest.roce_percent}%`")
        if latest and latest.roe_percent is not None:
            calc_summary.append(f"- **Return on Equity (ROE)**: `{latest.roe_percent}%`")

        output = (
            f"### 📊 Screener Structured Financials: **{stock.name}**\n\n"
            f"{table_md}\n\n"
            f"**Calculated Metrics & Financial Ratios**:\n"
            + "\n".join(calc_summary)
            + "\n\n💡 *Extracted from Screener-standardized regulatory exchange filings (P&L and Balance Sheet).* "
        )

        return {
            "success": True,
            "response": output,
            "stock_name": stock.name,
            "table_md": table_md,
            "sources": [f"Screener Financial Statements ({stock.name})", "Regulatory Exchange Filings"]
        }
