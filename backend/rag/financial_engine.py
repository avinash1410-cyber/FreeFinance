"""
Screener Quantitative Financial Engine.
Performs deterministic SQL aggregations, financial ratio calculations,
and Screener-style markdown tabular formatting for listed companies.
"""
import re
from decimal import Decimal
from typing import Dict, List, Optional, Any
from stock.models import Stock, StockFinancialStatement


class ScreenerFinancialEngine:
    @classmethod
    def find_stock(cls, query: str) -> Optional[Stock]:
        q = query.lower()
        stocks = list(Stock.objects.all())
        for s in stocks:
            s_name = s.name.lower()
            sym = re.findall(r'\(([^)]+)\)', s.name)
            sym_lower = sym[0].lower() if sym else ""
            if sym_lower and (sym_lower in q or sym_lower in q.split()):
                return s
            name_parts = s_name.split()
            if any(part in q for part in name_parts if len(part) > 3):
                return s
        return None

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

        calculations = []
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
        if latest and latest.borrowings:
            calc_summary.append(f"- **Total Borrowings (Debt)**: `₹{latest.borrowings:,.0f} Cr`")
        if latest and latest.roce_percent:
            calc_summary.append(f"- **Return on Capital Employed (ROCE)**: `{latest.roce_percent}%`")

        output = (
            f"### 📊 Screener Structured Data: **{stock.name}**\n\n"
            f"{table_md}\n\n"
            f"**Calculated Financial Metrics & Ratios**:\n"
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
