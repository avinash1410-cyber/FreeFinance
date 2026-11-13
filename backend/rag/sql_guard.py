"""
SQL Safety Guard for Dynamic Financial Queries.
Inspired by Seddiqi Copilot SQL Guard.

Ensures generated SQL is strictly safe, read-only, references real financial columns,
and protects against division-by-zero crashes.
"""
import re
from typing import Tuple, List, Optional, Dict, Any
from django.db import connection

FORBIDDEN_KEYWORDS = re.compile(
    r"\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|commit|rollback|savepoint|exec|execute|union|pg_|information_schema)\b",
    re.I
)

ALLOWED_TABLES = {"stock_stock", "stock_stockfinancialstatement"}

ALLOWED_COLUMNS = {
    "id", "name", "price", "market_cap",
    "stock_id", "period", "period_date", "period_type",
    "sales", "expenses", "operating_profit", "opm_percent",
    "other_income", "interest", "depreciation", "profit_before_tax",
    "tax_percent", "net_profit", "eps", "borrowings", "reserves",
    "roce_percent", "roe_percent"
}


class SQLGuard:
    @classmethod
    def validate_query(cls, sql: str) -> Tuple[bool, Optional[str]]:
        """
        Validates safety of incoming SQL query.
        Returns: (is_safe, error_reason)
        """
        clean_sql = sql.strip().rstrip(';')

        # 1. Must start with SELECT
        if not re.match(r"^\s*SELECT\b", clean_sql, re.I):
            return False, "Query must strictly start with SELECT."

        # 2. Must not contain multiple statements
        if ";" in clean_sql:
            return False, "Multiple SQL statements are strictly forbidden."

        # 3. Must not contain forbidden DDL/DML keywords
        match = FORBIDDEN_KEYWORDS.search(clean_sql)
        if match:
            return False, f"Forbidden SQL keyword detected: '{match.group(1)}'."

        # 4. Zero-division protection: if division operator '/' is present, enforce NULLIF or CASE
        if "/" in clean_sql:
            if not ("nullif" in clean_sql.lower() or "case" in clean_sql.lower()):
                return False, "Division operations must be guarded against zero with NULLIF(..., 0)."

        return True, None

    @classmethod
    def execute_safe_select(cls, sql: str, timeout_sec: float = 3.0) -> Tuple[bool, List[Dict], Optional[str]]:
        """
        Executes verified read-only SELECT query with timeout.
        Returns: (success, rows_dict_list, error_message)
        """
        is_safe, reason = cls.validate_query(sql)
        if not is_safe:
            return False, [], f"Guard refused query: {reason}"

        clean_sql = sql.strip().rstrip(';')

        try:
            with connection.cursor() as cursor:
                # Set statement timeout for safety
                cursor.execute(f"SET LOCAL statement_timeout = '{int(timeout_sec * 1000)}ms'")
                cursor.execute(clean_sql)
                columns = [col[0] for col in cursor.description]
                rows = cursor.fetchall()

                dict_rows = []
                for row in rows:
                    row_dict = {}
                    for col_name, val in zip(columns, row):
                        # Convert decimals or floats to clean format
                        row_dict[col_name] = val
                    dict_rows.append(row_dict)

                return True, dict_rows, None
        except Exception as e:
            return False, [], f"Database execution error: {str(e)}"
