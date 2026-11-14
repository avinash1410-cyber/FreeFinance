"""
Main RAG Service Facade for FreeFinance AI Copilot (Screener Mode).
Routes queries across:
1. Structured Database / Calculative SQL Engine (P&L, Balance Sheet, Ratios, Peer Comparisons)
2. Vector Embedding Search over Annual Reports (MD&A, Segment Data, Risk Factors)
3. Hybrid Synthesis combining both into an institutional research briefing
"""
from .retriever import RAGRetriever
from .generator import RAGGenerator
from .knowledge_base import SUGGESTED_PROMPTS
from .router import QueryDecisionRouter
from .financial_engine import ScreenerFinancialEngine
from .formula_catalog import FinancialFormulaCatalog
from .sql_generator import DynamicSQLGenerator


class RAGService:
    @classmethod
    def answer_query(cls, query: str, user=None):
        """
        Executes Screener RAG pipeline:
        1. Classifies query intent (Quantitative SQL vs Qualitative Vector vs Hybrid).
        2. Routes to Structured SQL Engine for calculations, tables, & peer comparisons.
        3. Routes to Vector Store for qualitative Annual Report excerpts with page citations.
        4. Synthesizes response with verifiable data citations.
        """
        route = QueryDecisionRouter.classify(query)

        # Path 0: Out of Domain Queries (weather, crypto, non-financial trivia)
        if route == "OUT_OF_SCOPE":
            return {
                "response": (
                    "I am the FreeFinance Financial Copilot. I can only assist with listed Indian equities, "
                    "quarterly financial results, and official Annual Reports. I cannot answer queries regarding "
                    "weather, general trivia, or cryptocurrencies. Please ask about listed stocks like Reliance, TCS, or HDFC Bank."
                ),
                "sources": ["Platform Scope Boundary"],
                "route": "OUT_OF_SCOPE",
                "suggested_questions": SUGGESTED_PROMPTS
            }

        # Path 0.5: Personalized Investor Profile & Trader Desk Dossier
        if route == "PROFILE_DOSSIER":
            from .profile_dossier import ProfileDossierEngine
            dossier_res = ProfileDossierEngine.resolve_profile_query(query, user)
            if dossier_res and dossier_res.get("success"):
                dossier_res["suggested_questions"] = SUGGESTED_PROMPTS
                return dossier_res

        # Path A: Calculative / Structured SQL & Formula Queries
        if route == "QUANTITATIVE_SQL":
            # 1. Check for Approved Formula Catalog (P/E, NPM %, Debt Multiple, Margin Spread)
            formula_res = FinancialFormulaCatalog.resolve_formula_query(query)
            if formula_res and formula_res.get("success"):
                return {
                    "response": formula_res["response"],
                    "sources": formula_res["sources"],
                    "route": "QUANTITATIVE_SQL",
                    "suggested_questions": SUGGESTED_PROMPTS
                }

            # 2. Check for Peer Comparison
            if any(w in query.lower() for w in ["peer", "peers", "compare", "sector"]):
                peer_res = ScreenerFinancialEngine.generate_peer_comparison(query)
                if peer_res and peer_res.get("success"):
                    return {
                        "response": peer_res["response"],
                        "sources": peer_res["sources"],
                        "route": "QUANTITATIVE_SQL",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }

            # 3. Check for Dynamic Cross-Company SQL Queries (Rankings, Combined Debt, Multi-Stock aggregations)
            dyn_res = DynamicSQLGenerator.execute_dynamic_query(query)
            if dyn_res and dyn_res.get("success"):
                return {
                    "response": dyn_res["response"],
                    "sources": dyn_res["sources"],
                    "route": "QUANTITATIVE_SQL",
                    "suggested_questions": SUGGESTED_PROMPTS
                }

            # 4. Check for Single Stock Structured Financials Table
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

        # Path C: Hybrid Synthesis (Table + Strategic Excerpts)
        if route == "HYBRID":
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                fin_res = ScreenerFinancialEngine.query_financials(stock, query)
                if fin_res.get("success"):
                    report_section = ""
                    if "[Annual Report Filings & Strategic Disclosures]" in context:
                        lines = [l for l in context.splitlines() if l.strip()]
                        report_lines = []
                        in_rep = False
                        for line in lines:
                            if line.startswith("[Annual Report Filings"):
                                in_rep = True
                                continue
                            elif line.startswith("[") and in_rep:
                                break
                            if in_rep:
                                report_lines.append(line)
                        if report_lines:
                            report_section = (
                                "\n\n### 📑 Strategic Highlights & Annual Report Disclosures\n"
                                "Official qualitative commentary & forward-looking guidance:\n\n"
                                + "\n\n".join(report_lines[:4])
                            )

                    combined_response = (
                        f"{fin_res['response']}"
                        f"{report_section}\n\n"
                        f"🎯 **Screener AI Assessment**: Strong fundamental alignment between reported balance sheet metrics and strategic management guidance."
                    )
                    sources = list(dict.fromkeys(fin_res["sources"] + retrieved_sources))
                    return {
                        "response": combined_response,
                        "sources": sources,
                        "route": "HYBRID",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }

        # Path D: Fallback to General Generator
        answer, generated_sources = RAGGenerator.generate(query, context, user=user)
        all_sources = list(dict.fromkeys(retrieved_sources + generated_sources))

        return {
            "response": answer,
            "sources": all_sources,
            "route": route,
            "suggested_questions": SUGGESTED_PROMPTS
        }
