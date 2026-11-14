"""
Query Decision Router for Screener RAG Agent.
Intelligently classifies incoming queries to decide between:
1. Structured Database / Calculative SQL Engine
2. Vector Embedding Search over Annual Reports
3. Hybrid (Combining both Structured Metrics + Qualitative Text)
"""
import re
from typing import Tuple

QUANTITATIVE_PATTERNS = re.compile(
    r"\b(?:revenue|sales|operating profit|opm|ebitda|net profit|eps|margin|p/e|pe ratio|"
    r"roce|roe|debt|borrowing|borrowings|reserves|balance sheet|quarterly results|results|"
    r"financials|last \d+ (?:months?|quarters?|years?)|6 month|growth|cagr|divided by|"
    r"calculate|compare quarterly|numbers|figures|tabular|peer|peers|peer comparison|sector comparison)\b",
    re.I
)

QUALITATIVE_PATTERNS = re.compile(
    r"\b(?:annual report|report|reports|filing|filings|capex|capital expenditure|strategy|strategic|expansion|"
    r"green energy|hydrogen|solar|5g|jio|wholesale|sme|digital banking|risk|risks|threat|"
    r"governance|management|commentary|chairman|message|vision|future plans|outlook|"
    r"esg|sustainability|why|reason|guidance|demerger|acquisition|order book|international|"
    r"ai|generative ai|genai|topaz|imobile|yono|blinkit|adoption|initiatives|initiative|"
    r"transformation|cognitive|platform|cloud|segment|review)\b",
    re.I
)

HYBRID_PATTERNS = re.compile(
    r"\b(?:fundamental breakdown|full breakdown|deep dive|complete analysis|comprehensive|"
    r"overview and outlook|screener analysis|fundamentals)\b",
    re.I
)

PROFILE_DOSSIER_PATTERNS = re.compile(
    r"\b(?:my (?:[\w-]+\s+)?(?:portfolio|holdings|stocks|balance|wallet|cash|watchlist|watchlists|favorites|favourites|profit|pnl|loss|returns|trades|orders|aum|fees?|desk|escrow)|"
    r"portfolio valuation|portfolio value|net worth|what is my net worth|what are my stocks|"
    r"traders? i hired|hired traders?|who made me the most|best trader|my clients?|best client|"
    r"top client|most profitable client|client with most|idle cash|how much aum|managed capital|"
    r"total earnings|my fees?|desk performance)\b",
    re.I
)

OUT_OF_SCOPE_PATTERNS = re.compile(
    r"\b(?:weather|temperature|forecast|climate|crypto|cryptocurrency|bitcoin|btc|ethereum|eth|"
    r"sports|cricket|ipl|football|soccer|recipe|movie|movies|celebrity|horoscope|joke)\b",
    re.I
)


class QueryDecisionRouter:
    @classmethod
    def classify(cls, query: str) -> str:
        """
        Returns one of:
        - 'OUT_OF_SCOPE': Queries clearly outside financial domain (weather, crypto, trivia)
        - 'PROFILE_DOSSIER': Personal portfolio, watchlists, hired traders, or trader desk intelligence
        - 'QUANTITATIVE_SQL': Needs structured DB metrics & deterministic calculations
        - 'QUALITATIVE_VECTOR': Needs vector embedding search over PDF Annual Reports
        - 'HYBRID': Benefits from both structured metrics and qualitative narrative
        - 'GENERAL': Standard platform context (portfolio, traders, live stock quotes)
        """
        q = query.strip()
        if OUT_OF_SCOPE_PATTERNS.search(q):
            return "OUT_OF_SCOPE"

        if PROFILE_DOSSIER_PATTERNS.search(q):
            return "PROFILE_DOSSIER"

        is_hybrid_explicit = bool(HYBRID_PATTERNS.search(q))
        is_quant = bool(QUANTITATIVE_PATTERNS.search(q))
        is_qual = bool(QUALITATIVE_PATTERNS.search(q))

        if is_hybrid_explicit or (is_quant and is_qual):
            return "HYBRID"
        elif is_quant:
            return "QUANTITATIVE_SQL"
        elif is_qual:
            return "QUALITATIVE_VECTOR"
        else:
            return "GENERAL"
