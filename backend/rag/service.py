"""
Main RAG Service Facade for FreeFinance AI Copilot (Screener Mode).
Routes queries across:
1. Structured Database / Calculative SQL Engine (P&L, Balance Sheet, Ratios)
2. Vector Embedding Search over Annual Reports
3. Hybrid Synthesis combining both
"""
from .retriever import RAGRetriever
from .generator import RAGGenerator
from .knowledge_base import SUGGESTED_PROMPTS
from .router import QueryDecisionRouter
from .financial_engine import ScreenerFinancialEngine


class RAGService:
    @classmethod
    def answer_query(cls, query: str, user=None):
        """
        Executes Screener RAG pipeline:
        1. Classifies query intent (Quantitative SQL vs Qualitative Vector vs Hybrid).
        2. Routes to Structured SQL Engine for calculations & financial tables.
        3. Routes to Vector Store for qualitative Annual Report excerpts.
        4. Synthesizes response with full data citations.
        """
        route = QueryDecisionRouter.classify(query)

        # Path A: Calculative / Structured SQL Queries
        if route == "QUANTITATIVE_SQL":
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                fin_res = ScreenerFinancialEngine.query_financials(stock, query)
                if fin_res.get("success"):
                    return {
                        "response": fin_res["response"],
                        "sources": fin_res["sources"],
                        "route": "QUANTITATIVE_SQL",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }

        # Path B: Qualitative Vector Search or Hybrid
        context, retrieved_sources = RAGRetriever.retrieve(query, user=user)

        # If Hybrid, attach the calculated financial table as context
        if route == "HYBRID":
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                fin_res = ScreenerFinancialEngine.query_financials(stock, query)
                if fin_res.get("success"):
                    context = fin_res["response"] + "\n\n" + context
                    retrieved_sources.extend(fin_res["sources"])

        answer, generated_sources = RAGGenerator.generate(query, context, user=user)
        all_sources = list(dict.fromkeys(retrieved_sources + generated_sources))

        return {
            "response": answer,
            "sources": all_sources,
            "route": route,
            "suggested_questions": SUGGESTED_PROMPTS
        }
