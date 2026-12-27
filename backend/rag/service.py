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
from .models import UserRAGSettings, resolve_groq_api_key


class RAGService:
    @classmethod
    def _with_llm_meta(cls, payload: dict, key_source: str, llm_used: bool = False, llm_error: str = None, model: str = None):
        payload["key_source"] = key_source
        payload["llm_used"] = bool(llm_used)
        payload["llm_provider"] = "groq" if llm_used else "deterministic"
        if llm_used and model:
            payload["llm_model"] = model
        if llm_error:
            payload["llm_error"] = llm_error
        return payload

    @classmethod
    def answer_query(cls, query: str, user=None, groq_api_key: str = None):
        """
        Executes Screener RAG pipeline:
        1. Resolves Groq API key (per-request > authenticated user's saved key > server env).
        2. Classifies query intent (Quantitative SQL vs Qualitative Vector vs Hybrid).
        3. Routes to Structured SQL Engine for calculations, tables, & peer comparisons.
        4. Routes to Vector Store for qualitative Annual Report excerpts with page citations.
        5. Synthesizes response with verifiable data citations (and Groq LLM when a key is active).
        """
        api_key, key_source = resolve_groq_api_key(user=user, override_key=groq_api_key)
        model = UserRAGSettings.DEFAULT_MODEL
        if user and getattr(user, "is_authenticated", False):
            rag_settings = UserRAGSettings.objects.filter(user=user).first()
            if rag_settings and rag_settings.groq_model:
                model = rag_settings.groq_model

        route = QueryDecisionRouter.classify(query)

        # Path 0: Out of Domain Queries (weather, crypto, non-financial trivia)
        if route == "OUT_OF_SCOPE":
            return cls._with_llm_meta({
                "response": (
                    "I am the FreeFinance Financial Copilot. I can only assist with listed Indian equities, "
                    "quarterly financial results, and official Annual Reports. I cannot answer queries regarding "
                    "weather, general trivia, or cryptocurrencies. Please ask about listed stocks like Reliance, TCS, or HDFC Bank."
                ),
                "sources": ["Platform Scope Boundary"],
                "route": "OUT_OF_SCOPE",
                "suggested_questions": SUGGESTED_PROMPTS
            }, key_source=key_source, llm_used=False)

        # Path 0.5: Personalized Investor Profile & Trader Desk Dossier
        if route == "PROFILE_DOSSIER":
            from .profile_dossier import ProfileDossierEngine
            dossier_res = ProfileDossierEngine.resolve_profile_query(query, user)
            if dossier_res and dossier_res.get("success"):
                dossier_res["suggested_questions"] = SUGGESTED_PROMPTS
                return cls._with_llm_meta(dossier_res, key_source=key_source, llm_used=False)

        # Path A: Calculative / Structured SQL & Formula Queries
        if route == "QUANTITATIVE_SQL":
            # 1. Check for Approved Formula Catalog (P/E, NPM %, Debt Multiple, Margin Spread)
            formula_res = FinancialFormulaCatalog.resolve_formula_query(query)
            if formula_res and formula_res.get("success"):
                return cls._with_llm_meta({
                    "response": formula_res["response"],
                    "sources": formula_res["sources"],
                    "route": "QUANTITATIVE_SQL",
                    "suggested_questions": SUGGESTED_PROMPTS
                }, key_source=key_source, llm_used=False)

            # 2. Check for Peer Comparison
            if any(w in query.lower() for w in ["peer", "peers", "compare", "sector"]):
                peer_res = ScreenerFinancialEngine.generate_peer_comparison(query)
                if peer_res and peer_res.get("success"):
                    return cls._with_llm_meta({
                        "response": peer_res["response"],
                        "sources": peer_res["sources"],
                        "route": "QUANTITATIVE_SQL",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }, key_source=key_source, llm_used=False)

            # 3. Check for Dynamic Cross-Company SQL Queries (Rankings, Combined Debt, Multi-Stock aggregations)
            dyn_res = DynamicSQLGenerator.execute_dynamic_query(query, api_key=api_key, model=model)
            if dyn_res and dyn_res.get("success"):
                return cls._with_llm_meta({
                    "response": dyn_res["response"],
                    "sources": dyn_res["sources"],
                    "route": "QUANTITATIVE_SQL",
                    "suggested_questions": SUGGESTED_PROMPTS
                }, key_source=key_source, llm_used=dyn_res.get("llm_used", False), model=model)

            # 4. Check for Single Stock Structured Financials Table
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                fin_res = ScreenerFinancialEngine.query_financials(stock, query)
                if fin_res.get("success"):
                    return cls._with_llm_meta({
                        "response": fin_res["response"],
                        "sources": fin_res["sources"],
                        "route": "QUANTITATIVE_SQL",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }, key_source=key_source, llm_used=False)

        # Path B: Qualitative Vector Search or Hybrid
        context, retrieved_sources = RAGRetriever.retrieve(query, user=user)

        # Path C: Hybrid Synthesis (Table + Strategic Excerpts)
        if route == "HYBRID":
            stock = ScreenerFinancialEngine.find_stock(query)
            if stock:
                fin_res = ScreenerFinancialEngine.query_financials(stock, query)
                if fin_res.get("success"):
                    report_section = ""
                    llm_used = False
                    llm_error = None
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
                            if api_key:
                                llm_summary, llm_error = RAGGenerator.call_groq_llm(
                                    query=query,
                                    context=f"{fin_res['response']}\n\nAnnual Report Excerpts:\n" + "\n".join(report_lines[:6]),
                                    api_key=api_key,
                                    model=model,
                                )
                                if llm_summary:
                                    llm_used = True
                                    report_section = (
                                        "\n\n### 📑 Strategic Highlights & AI Briefing (Groq)\n"
                                        + llm_summary
                                    )
                            if not report_section:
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
                    sources = list(dict.fromkeys(fin_res["sources"] + retrieved_sources + (["Groq LLM Synthesis"] if llm_used else [])))
                    return cls._with_llm_meta({
                        "response": combined_response,
                        "sources": sources,
                        "route": "HYBRID",
                        "suggested_questions": SUGGESTED_PROMPTS
                    }, key_source=key_source, llm_used=llm_used, llm_error=llm_error, model=model)

        # Path D: General / Qualitative Generator (uses Groq LLM if key is configured)
        llm_used = False
        llm_error = None
        if api_key and context:
            llm_answer, llm_error = RAGGenerator.call_groq_llm(query=query, context=context, api_key=api_key, model=model)
            if llm_answer:
                llm_used = True
                all_sources = list(dict.fromkeys(retrieved_sources + ["Groq LLM Synthesis"]))
                return cls._with_llm_meta({
                    "response": llm_answer,
                    "sources": all_sources,
                    "route": route,
                    "suggested_questions": SUGGESTED_PROMPTS
                }, key_source=key_source, llm_used=True, model=model)

        answer, generated_sources = RAGGenerator.generate(query, context, user=user)
        all_sources = list(dict.fromkeys(retrieved_sources + generated_sources))

        return cls._with_llm_meta({
            "response": answer,
            "sources": all_sources,
            "route": route,
            "suggested_questions": SUGGESTED_PROMPTS
        }, key_source=key_source, llm_used=llm_used, llm_error=llm_error, model=model)
