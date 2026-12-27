"""
Dynamic Text-to-SQL Generator for Screener RAG Engine.
Transforms ad-hoc natural language queries into guarded PostgreSQL queries.
"""
import os
import re
import urllib.request
import json
from decimal import Decimal
from typing import Dict, List, Optional, Any, Tuple

from rag.sql_guard import SQLGuard
from stock.models import Stock, StockFinancialStatement


FINANCIAL_SCHEMA_PROMPT = """
PostgreSQL Database Schema:
Table: stock_stock
- id: integer (primary key)
- name: varchar(60) (e.g. 'Reliance Industries (RELIANCE)', 'Tata Consultancy (TCS)')
- price: integer (Current Market Price in Rupees)

Table: stock_stockfinancialstatement
- id: integer (primary key)
- stock_id: integer (foreign key to stock_stock.id)
- period_type: varchar(15) ('QUARTERLY' or 'ANNUAL')
- period: varchar(20) ('Jun 2024', 'Sep 2024', 'Dec 2024', 'Mar 2025')
- period_date: date ('2024-06-30', '2024-09-30', '2024-12-31', '2025-03-31')
- sales: numeric (Quarterly Sales in ₹ Crores)
- expenses: numeric (Quarterly Expenses in ₹ Crores)
- operating_profit: numeric (Operating Profit in ₹ Crores)
- opm_percent: numeric (Operating Profit Margin %)
- net_profit: numeric (Net Profit in ₹ Crores)
- eps: numeric (Earnings Per Share in ₹)
- borrowings: numeric (Total Debt/Borrowings in ₹ Crores)
- reserves: numeric (Reserves & Surplus in ₹ Crores)
- roce_percent: numeric (Return on Capital Employed %)
- roe_percent: numeric (Return on Equity %)

Rules:
1. Write ONLY ONE valid SELECT SQL query.
2. For division (/), ALWAYS use NULLIF(denominator, 0) to prevent division by zero.
3. Filter by period_type = 'QUARTERLY' unless annual is explicitly requested.
4. Join stock_stock s ON s.id = f.stock_id.
5. Output ONLY the raw SQL query without markdown fences, quotes, or conversational text.
"""


class DynamicSQLGenerator:
    @classmethod
    def call_groq_llm_for_sql(cls, query: str, api_key: Optional[str] = None, model: str = "llama-3.1-8b-instant") -> Optional[str]:
        resolved_key = (api_key or os.getenv("GROQ_API_KEY") or "").strip()
        if not resolved_key:
            return None

        body = json.dumps({
            "model": model or "llama-3.1-8b-instant",
            "messages": [
                {"role": "system", "content": FINANCIAL_SCHEMA_PROMPT},
                {"role": "user", "content": f"Write a SQL query for: {query}"}
            ],
            "temperature": 0.0,
            "max_tokens": 256
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {resolved_key}"
            }
        )

        try:
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                sql = data["choices"][0]["message"]["content"].strip()
                sql = re.sub(r"^```sql\s*", "", sql, flags=re.I)
                sql = re.sub(r"^```\s*", "", sql)
                sql = re.sub(r"\s*```$", "", sql).strip()
                return sql
        except Exception:
            return None

    @classmethod
    def generate_pattern_sql(cls, query: str) -> Optional[str]:
        """
        Deterministic SQL template generator for common cross-company queries
        when Groq is offline or not configured.
        """
        q = query.lower()

        # Pattern 1: Combined / Total debt of banks or sector
        if any(w in q for w in ["combined debt", "total debt", "total borrowings"]) and any(w in q for w in ["bank", "banking"]):
            return (
                "SELECT SUM(f.borrowings) AS total_debt_crores "
                "FROM stock_stockfinancialstatement f "
                "JOIN stock_stock s ON s.id = f.stock_id "
                "WHERE f.period = 'Mar 2025' AND f.period_type = 'QUARTERLY' "
                "AND (s.name ILIKE '%HDFC%' OR s.name ILIKE '%ICICI%' OR s.name ILIKE '%State Bank%')"
            )

        # Pattern 2: Rank zero debt companies by profit or ROCE
        if "zero debt" in q and any(w in q for w in ["rank", "highest", "top", "roce"]):
            return (
                "SELECT s.name AS company, f.sales, f.net_profit, f.roce_percent, f.borrowings "
                "FROM stock_stockfinancialstatement f "
                "JOIN stock_stock s ON s.id = f.stock_id "
                "WHERE f.period = 'Mar 2025' AND f.period_type = 'QUARTERLY' AND f.borrowings = 0 "
                "ORDER BY f.roce_percent DESC"
            )

        # Pattern 3: Highest operating margin companies
        if any(w in q for w in ["highest margin", "highest opm", "top margin", "rank by margin"]):
            return (
                "SELECT s.name AS company, f.sales, f.operating_profit, f.opm_percent "
                "FROM stock_stockfinancialstatement f "
                "JOIN stock_stock s ON s.id = f.stock_id "
                "WHERE f.period = 'Mar 2025' AND f.period_type = 'QUARTERLY' "
                "ORDER BY f.opm_percent DESC LIMIT 5"
            )

        # Pattern 4: Combined revenue of IT sector
        if any(w in q for w in ["total revenue", "combined revenue", "total sales"]) and any(w in q for w in ["it", "tech", "software"]):
            return (
                "SELECT SUM(f.sales) AS total_it_sales_crores "
                "FROM stock_stockfinancialstatement f "
                "JOIN stock_stock s ON s.id = f.stock_id "
                "WHERE f.period = 'Mar 2025' AND f.period_type = 'QUARTERLY' "
                "AND (s.name ILIKE '%TCS%' OR s.name ILIKE '%Infosys%')"
            )

        return None

    @classmethod
    def execute_dynamic_query(cls, query: str, api_key: Optional[str] = None, model: str = "llama-3.1-8b-instant") -> Optional[Dict[str, Any]]:
        # 1. Try Groq Text-to-SQL if API key is present
        sql = cls.call_groq_llm_for_sql(query, api_key=api_key, model=model)
        llm_used = bool(sql)

        # 2. Fallback to deterministic SQL pattern
        if not sql:
            sql = cls.generate_pattern_sql(query)

        if not sql:
            return None

        # 3. Pass through strict security guard
        is_safe, rows, error_msg = SQLGuard.execute_safe_select(sql)
        if not is_safe or not rows:
            return None

        # 4. Format into clean Markdown output
        headers = list(rows[0].keys())
        clean_headers = [h.replace('_', ' ').title() for h in headers]
        table_rows = []

        for r in rows:
            row_vals = []
            for h in headers:
                val = r[h]
                if isinstance(val, (int, float, Decimal)):
                    if "percent" in h or "pct" in h or "opm" in h or "roce" in h:
                        row_vals.append(f"{val:.2f}%")
                    elif "price" in h or "sales" in h or "profit" in h or "debt" in h or "borrowings" in h:
                        row_vals.append(f"₹{val:,.0f} Cr" if val >= 1000 else f"₹{val:,.0f}")
                    else:
                        row_vals.append(f"{val:,.2f}")
                else:
                    row_vals.append(str(val))
            table_rows.append(f"| {' | '.join(row_vals)} |")

        table_md = (
            f"| {' | '.join(clean_headers)} |\n"
            f"| {' | '.join(['---'] * len(clean_headers))} |\n"
            + "\n".join(table_rows)
        )

        output = (
            f"### 🧮 Custom Dynamic Financial Query Result\n\n"
            f"{table_md}\n\n"
            f"<details>\n<summary>🔍 <b>Executed Safe PostgreSQL Query</b></summary>\n\n"
            f"```sql\n{sql}\n```\n</details>\n\n"
            f"💡 *Computed deterministically by PostgreSQL with strict zero-division protection.*"
        )

        return {
            "success": True,
            "response": output,
            "sql": sql,
            "rows": rows,
            "llm_used": llm_used,
            "sources": ["PostgreSQL Dynamic Financial Ledger", "Quarterly Exchange Filings"]
        }
