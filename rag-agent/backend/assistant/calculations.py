import re
import json
from pathlib import Path
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP


def _number(value):
    try:
        return Decimal(str(value).replace(",", "").replace("₹", "").strip())
    except (InvalidOperation, AttributeError):
        return None


def calculate_from_query(query):
    text = query or ""
    catalog_path = Path(__file__).resolve().parent / "formulas" / "catalog.json"
    with catalog_path.open(encoding="utf-8") as handle:
        formula = json.load(handle)["formulas"][0]
    price_match = re.search(r"\b(?:share\s+)?price\s*(?:(?:=|:|is|of)\s*)?₹?([\d,]+(?:\.\d+)?)", text, re.I)
    eps_match = re.search(r"\b(?:eps|earnings per share)\s*(?:(?:=|:|is|of)\s*)?₹?([\d,]+(?:\.\d+)?)", text, re.I)
    is_pe = re.search(r"\bp\s*/\s*e\b|\bpe ratio\b|\bprice.?to.?earnings\b", text, re.I)
    if is_pe and (price_match or eps_match or re.search(r"\b(?:calculate|compute|work out)\b", text, re.I)):
        if price_match and eps_match:
            price = _number(price_match.group(1))
            eps = _number(eps_match.group(1))
            if price is not None and eps is not None and price >= 0 and eps > 0:
                ratio = (price / eps).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                return [{
                    "name": formula["name"] + " from user-provided inputs",
                    "formula": formula["display"],
                    "inputs": [
                        {"name": "share price", "value": str(price), "source": "user-provided"},
                        {"name": "EPS", "value": str(eps), "source": "user-provided; period not supplied"},
                    ],
                    "result": "{}x".format(ratio),
                    "limitations": ["The calculation uses only the values in your question; it is not a live market quote."],
                }]
            reason = "Share price must be zero or greater and EPS must be greater than zero."
        else:
            reason = "Provide both values, for example: calculate P/E with price 100 and EPS 5. EPS period and source are needed for market interpretation."
        return [{
            "name": formula["name"],
            "formula": formula["display"],
            "inputs": [],
            "result": None,
            "limitations": [reason],
        }]
    return []

