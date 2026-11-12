import json
import re
from pathlib import Path

from .ingestion.registry import DATA_DIR
from .search.index import search
from .search.vector_engine import AnnualReportVectorStore


INDEX_PATH = DATA_DIR / "index" / "chunks.json"
SEARCH_INDEX_PATH = DATA_DIR / "index" / "search.json"
VECTOR_INDEX_PATH = DATA_DIR / "index" / "vector_index.json"
FORMULAS_PATH = Path(__file__).resolve().parent / "formulas" / "catalog.json"

_VECTOR_STORE = None


def get_vector_store():
    global _VECTOR_STORE
    if _VECTOR_STORE is None and VECTOR_INDEX_PATH.exists():
        _VECTOR_STORE = AnnualReportVectorStore.load(str(VECTOR_INDEX_PATH))
    return _VECTOR_STORE


def load_chunks():
    if not INDEX_PATH.exists():
        return []
    with INDEX_PATH.open(encoding="utf-8") as handle:
        return json.load(handle)


def load_search_index():
    if not SEARCH_INDEX_PATH.exists():
        return None
    with SEARCH_INDEX_PATH.open(encoding="utf-8") as handle:
        return json.load(handle)


def load_formulas():
    with FORMULAS_PATH.open(encoding="utf-8") as handle:
        return json.load(handle)["formulas"]


def formula_answer(query):
    text = (query or "").lower()
    for formula in load_formulas():
        if any(alias in text for alias in formula["aliases"]):
            if re.search(r"\b(?:what is|what does|define|explain)\b", text) and not re.search(r"\b(?:calculate|compute|work out)\b", text):
                return {
                    "response": formula["definition"], "citations": [],
                    "data_status": "approved_formula", "limitations": [formula["interpretation"]],
                }
    return None


def answer_from_documents(query, company_slug=None):
    # Auto-detect company from query if not explicitly passed
    q_lower = query.lower()
    if not company_slug:
        if "reliance" in q_lower or "ril" in q_lower or "jio" in q_lower:
            company_slug = "reliance-industries"
        elif "hdfc" in q_lower:
            company_slug = "hdfc-bank"
        elif "adani" in q_lower:
            company_slug = "adani-enterprises"

    # 1. Try Dense Semantic Vector Search first
    vector_store = get_vector_store()
    matches = []
    if vector_store:
        matches = vector_store.search(query, top_k=4, company_slug=company_slug)

    # 2. Fallback to sparse lexical search if vector store not loaded
    if not matches:
        chunks = load_chunks()
        if not chunks:
            return {
                "response": "The document index has not been built yet. Run the document ingestion command first.",
                "citations": [], "data_status": "index_missing", "limitations": [],
            }
        matches = search(query, chunks, company_slug=company_slug, index=load_search_index())

    if not matches:
        return {
            "response": "I could not find matching information in the official annual reports and SEBI booklet. Please refine your query or specify a company.",
            "citations": [], "data_status": "knowledge_not_found",
            "limitations": ["This assistant grounds answers strictly in indexed company filings and SEBI documents."],
        }

    citations = []
    excerpts = []
    seen = set()

    for match in matches:
        text_snippet = match.get("text", "").strip()
        page_num = match.get("page", 1)
        comp_name = match.get("company_name") or match.get("title") or "Annual Report"
        citation_label = f"[{comp_name}, Page {page_num}]"

        excerpts.append(f"**From {citation_label}**:\n> \"{text_snippet}\"")

        key = (match.get("source_id") or comp_name, page_num)
        if key not in seen:
            seen.add(key)
            citations.append({
                "title": match.get("title", comp_name),
                "publisher": match.get("publisher", comp_name),
                "url": f"{match.get('url', '')}#page={page_num}",
                "company_slug": match.get("company_slug"),
                "fiscal_year": match.get("fiscal_year"),
                "source_type": "annual_report",
                "page": page_num,
                "score": match.get("score"),
            })

    header = f"### 📑 Annual Report Insights"
    if company_slug:
        header += f" ({company_slug.replace('-', ' ').title()})"

    formatted_response = f"{header}\n\n" + "\n\n".join(excerpts)

    return {
        "response": formatted_response,
        "citations": citations,
        "data_status": "vector_document_retrieval",
        "limitations": [
            "Passages are verified excerpts from official Annual Reports. Verify full financial context on the cited page numbers."
        ],
    }


def company_catalog():
    return [
        {"slug": "reliance-industries", "symbol": "RELIANCE", "name": "Reliance Industries Limited"},
        {"slug": "adani-enterprises", "symbol": "ADANIENT", "name": "Adani Enterprises Limited"},
        {"slug": "hdfc-bank", "symbol": "HDFCBANK", "name": "HDFC Bank Limited"},
    ]
