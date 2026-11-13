"""
Fixed Financial Formula Catalog.
Computes deterministic financial formulas with exact arithmetic and step-by-step math breakdowns.
Follows the Seddiqi Copilot pattern: code executes the math, never the model.
"""
from decimal import Decimal
from typing import Dict, List, Optional, Any, Tuple
import re

from stock.models import Stock, StockFinancialStatement
from rag.financial_engine import ScreenerFinancialEngine


class FinancialFormulaCatalog:
    """
    Catalog of approved standard financial formulas with zero-division guards.
    """

    @classmethod
    def calculate_pe_ratio(cls, stock: Stock) -> Dict[str, Any]:
        """
        P/E Ratio = Current Market Price (CMP) / TTM Diluted EPS.
        TTM Diluted EPS = Sum of last 4 quarters EPS.
        """
        quarterly = list(StockFinancialStatement.objects.filter(
            stock=stock, period_type='QUARTERLY'
        ).order_by('-period_date')[:4])

        if not quarterly:
            return {"success": False, "message": f"No quarterly statements recorded for {stock.name}"}

        ttm_eps = sum(q.eps for q in quarterly)
        cmp_price = Decimal(str(stock.price))

        if ttm_eps <= 0:
            pe_val = "N/A (Loss-making / negative EPS)"
            explanation = f"CMP: ₹{cmp_price:,} | TTM EPS: ₹{ttm_eps:.2f} (Loss-making company)"
        else:
            pe = cmp_price / ttm_eps
            pe_val = f"{pe:.2f}x"
            quarters_str = ", ".join(f"{q.period} (₹{q.eps:.2f})" for q in reversed(quarterly))
            explanation = (
                f"- **Current Market Price (CMP)**: `₹{cmp_price:,}`\n"
                f"- **Trailing 12-Month (TTM) EPS**: `₹{ttm_eps:.2f}`\n"
                f"  *(Breakdown across 4 Quarters: {quarters_str})*\n"
                f"- **Formula Calculation**: `₹{cmp_price:,} / ₹{ttm_eps:.2f} = {pe:.2f}x`"
            )

        output = (
            f"### 📐 Financial Formula: **Price-to-Earnings (P/E) Ratio**\n"
            f"**Company**: {stock.name}\n\n"
            f"**Result**: **`{pe_val}`**\n\n"
            f"**Step-by-Step Calculation**:\n"
            f"{explanation}\n\n"
            f"💡 *Extracted from live exchange quote and audited quarterly EPS filings.*"
        )

        return {
            "success": True,
            "formula_name": "P/E Ratio",
            "result": pe_val,
            "response": output,
            "sources": [f"Live Exchange LTP ({stock.name})", "Quarterly Regulatory Filings"]
        }

    @classmethod
    def calculate_net_profit_margin(cls, stock: Stock) -> Dict[str, Any]:
        """
        Net Profit Margin (NPM %) = (Net Profit / Sales) * 100
        """
        latest_q = StockFinancialStatement.objects.filter(
            stock=stock, period_type='QUARTERLY'
        ).order_by('-period_date').first()

        if not latest_q or latest_q.sales <= 0:
            return {"success": False, "message": f"Insufficient sales data for {stock.name}"}

        npm = (latest_q.net_profit / latest_q.sales) * 100

        output = (
            f"### 📐 Financial Formula: **Net Profit Margin (NPM %)**\n"
            f"**Company**: {stock.name} ({latest_q.period})\n\n"
            f"**Result**: **`{npm:.2f}%`**\n\n"
            f"**Step-by-Step Calculation**:\n"
            f"- **Net Profit**: `₹{latest_q.net_profit:,.0f} Cr`\n"
            f"- **Revenue / Sales**: `₹{latest_q.sales:,.0f} Cr`\n"
            f"- **Formula**: `(Net Profit / Sales) * 100`\n"
            f"- **Arithmetic**: `(₹{latest_q.net_profit:,.0f} / ₹{latest_q.sales:,.0f}) * 100 = {npm:.2f}%`\n\n"
            f"💡 *Computed deterministically from latest quarterly regulatory filings.*"
        )

        return {
            "success": True,
            "formula_name": "Net Profit Margin",
            "result": f"{npm:.2f}%",
            "response": output,
            "sources": [f"Quarterly Regulatory Filings ({stock.name})"]
        }

    @classmethod
    def calculate_debt_to_profit(cls, stock: Stock) -> Dict[str, Any]:
        """
        Debt-to-Annual Profit Multiple = Total Borrowings / TTM Net Profit
        Measures how many years of current profit it would take to extinguish total debt.
        """
        quarterly = list(StockFinancialStatement.objects.filter(
            stock=stock, period_type='QUARTERLY'
        ).order_by('-period_date')[:4])

        if not quarterly:
            return {"success": False, "message": f"No quarterly statements recorded for {stock.name}"}

        latest_q = quarterly[0]
        debt = latest_q.borrowings or Decimal(0)
        ttm_profit = sum(q.net_profit for q in quarterly)

        if debt == 0:
            result_val = "0.0x (Zero Debt Company)"
            explanation = f"Company has `₹0` outstanding borrowings (virtually debt-free)."
        elif ttm_profit <= 0:
            result_val = "N/A (Loss-making company)"
            explanation = f"Total Debt is `₹{debt:,.0f} Cr`, but TTM Net Profit is non-positive (`₹{ttm_profit:,.0f} Cr`)."
        else:
            multiple = debt / ttm_profit
            result_val = f"{multiple:.2f}x"
            explanation = (
                f"- **Total Outstanding Debt (Borrowings)**: `₹{debt:,.0f} Cr`\n"
                f"- **Annual TTM Net Profit (4 Quarters)**: `₹{ttm_profit:,.0f} Cr`\n"
                f"- **Formula**: `Total Borrowings / TTM Net Profit`\n"
                f"- **Arithmetic**: `₹{debt:,.0f} Cr / ₹{ttm_profit:,.0f} Cr = {multiple:.2f} years`\n"
                f"*(It would take approx {multiple:.1f} years of annualized net earnings to retire total outstanding debt)*"
            )

        output = (
            f"### 📐 Financial Formula: **Debt-to-Annual Profit Multiple**\n"
            f"**Company**: {stock.name}\n\n"
            f"**Result**: **`{result_val}`**\n\n"
            f"**Step-by-Step Calculation**:\n"
            f"{explanation}\n\n"
            f"💡 *Extracted from Balance Sheet borrowings and 4-quarter cumulative P&L filings.*"
        )

        return {
            "success": True,
            "formula_name": "Debt-to-Profit Multiple",
            "result": result_val,
            "response": output,
            "sources": [f"Balance Sheet Filings ({stock.name})"]
        }

    @classmethod
    def calculate_margin_spread(cls, stock_a: Stock, stock_b: Stock) -> Dict[str, Any]:
        """
        Operating Margin Spread (Delta) = OPM(Company A) - OPM(Company B)
        """
        q_a = StockFinancialStatement.objects.filter(stock=stock_a, period_type='QUARTERLY').order_by('-period_date').first()
        q_b = StockFinancialStatement.objects.filter(stock=stock_b, period_type='QUARTERLY').order_by('-period_date').first()

        if not q_a or not q_b:
            return {"success": False, "message": "Missing quarterly statements for comparison."}

        opm_a = q_a.opm_percent
        opm_b = q_b.opm_percent
        spread = opm_a - opm_b
        higher_company = stock_a.name if spread > 0 else stock_b.name
        abs_spread = abs(spread)

        output = (
            f"### 📐 Financial Formula: **Operating Margin Spread**\n"
            f"**Comparison**: {stock_a.name} vs {stock_b.name}\n\n"
            f"**Result**: **`{abs_spread:.2f}%` spread in favor of {higher_company.split('(')[0].strip()}**\n\n"
            f"**Step-by-Step Calculation**:\n"
            f"- **{stock_a.name} ({q_a.period}) OPM**: `{opm_a:.2f}%`\n"
            f"- **{stock_b.name} ({q_b.period}) OPM**: `{opm_b:.2f}%`\n"
            f"- **Formula**: `OPM({stock_a.name.split('(')[0].strip()}) - OPM({stock_b.name.split('(')[0].strip()})`\n"
            f"- **Arithmetic**: `{opm_a:.2f}% - {opm_b:.2f}% = {spread:+.2f}%`\n\n"
            f"💡 *Computed deterministically from latest audited quarterly reports.*"
        )

        return {
            "success": True,
            "formula_name": "Margin Spread",
            "result": f"{abs_spread:.2f}%",
            "response": output,
            "sources": [f"Quarterly Filings ({stock_a.name})", f"Quarterly Filings ({stock_b.name})"]
        }

    @classmethod
    def resolve_formula_query(cls, query: str) -> Optional[Dict[str, Any]]:
        """
        Parses incoming natural query to identify approved formula requests.
        Returns execution result or None if query is not a standard catalog formula.
        """
        q = query.lower()

        # 1. P/E Ratio Request
        if any(w in q for w in ["p/e", "pe ratio", "price to earnings", "price-to-earnings"]):
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                return cls.calculate_pe_ratio(stock)

        # 2. Net Profit Margin Request
        if any(w in q for w in ["net profit margin", "npm", "net margin"]):
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                return cls.calculate_net_profit_margin(stock)

        # 3. Debt to Profit Multiple Request
        if any(w in q for w in ["debt to profit", "debt multiple", "years of profit to pay off debt", "debt to annual profit"]):
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                return cls.calculate_debt_to_profit(stock)

        # 4. Margin Spread between two companies
        if any(w in q for w in ["spread", "margin difference", "difference between", "margin gap"]):
            # Find two stocks in query
            stocks = list(Stock.objects.all())
            matched = []
            for s in stocks:
                sym_match = re.findall(r'\(([^)]+)\)', s.name)
                sym = sym_match[0].lower() if sym_match else ""
                s_name = s.name.lower().split('(')[0].strip()
                if (sym and re.search(rf"\b{re.escape(sym)}\b", q)) or (s_name and s_name in q):
                    matched.append(s)

            if len(matched) >= 2:
                return cls.calculate_margin_spread(matched[0], matched[1])

        return None
