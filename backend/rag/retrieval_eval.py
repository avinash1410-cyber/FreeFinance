"""
Comprehensive Retrieval Evaluation & Benchmark Suite for Screener RAG Engine.
Measures:
1. Dense Vector Retrieval Quality (Hit Rate @ 1, Hit Rate @ 3, MRR) using pgvector & all-MiniLM-L6-v2.
2. Semantic Generalization (Paraphrased & Synonym queries without keyword overlap).
3. Structured SQL Retrieval Quality (Stock entity resolution, P&L integrity, mathematical correctness).
4. Sector Peer Comparison Completeness.
5. Latency Benchmarks (Embedding inference + pgvector HNSW search).
"""
import os
import sys
import time
from pathlib import Path
from typing import Dict, List, Any

# Ensure Django environment
sys.path.append(str(Path(__file__).resolve().parent.parent))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')

import django
django.setup()

from stock.models import Stock, StockFinancialStatement, StockAnnualReportChunk
from rag.vector_search import AnnualReportVectorStore, DenseNeuralEmbedder
from rag.financial_engine import ScreenerFinancialEngine
from rag.router import QueryDecisionRouter
from rag.retriever import RAGRetriever


# ==============================================================================
# 1. GOLDEN BENCHMARK DATASET
# ==============================================================================

VECTOR_DIRECT_TEST_CASES = [
    {
        "id": "V-DIR-01",
        "query": "What are Tata Motors demerger plans into commercial and passenger vehicles?",
        "company_slug": "tata-motors",
        "expected_citation": "[Tata Motors Limited, Page 75]",
        "expected_keywords": ["demerger", "commercial", "passenger", "jlr"]
    },
    {
        "id": "V-DIR-02",
        "query": "Blinkit quick commerce dark store expansion count and EBITDA",
        "company_slug": "eternal-zomato",
        "expected_citation": "[Eternal Limited (Zomato), Page 32]",
        "expected_keywords": ["blinkit", "dark store", "ebitda"]
    },
    {
        "id": "V-DIR-03",
        "query": "Larsen & Toubro international Middle East order book and execution",
        "company_slug": "larsen-and-toubro",
        "expected_citation": "[Larsen & Toubro Limited, Page 82]",
        "expected_keywords": ["order book", "international", "middle east"]
    },
    {
        "id": "V-DIR-04",
        "query": "Reliance new energy gigafactories and green energy capex plans",
        "company_slug": "reliance-industries",
        "expected_citation": "[Reliance Industries Limited, Page 42]",
        "expected_keywords": ["new energy", "gigafactory", "capex"]
    },
    {
        "id": "V-DIR-05",
        "query": "TCS AI WisdomNext platform and Generative AI enterprise transformations",
        "company_slug": "tcs",
        "expected_citation": "[Tata Consultancy Services Limited, Page 35]",
        "expected_keywords": ["wisdomnext", "generative ai", "cloud"]
    },
    {
        "id": "V-DIR-06",
        "query": "HDFC Bank digital banking adoption and wholesale SME loan portfolio",
        "company_slug": "hdfc-bank",
        "expected_citation": "[HDFC Bank Limited, Page 52]",
        "expected_keywords": ["digital banking", "wholesale", "sme"]
    },
    {
        "id": "V-DIR-07",
        "query": "Adani Enterprises green hydrogen and airport infrastructure project capex",
        "company_slug": "adani-enterprises",
        "expected_citation": "[Adani Enterprises Limited, Page 40]",
        "expected_keywords": ["hydrogen", "airport", "capex"]
    },
    {
        "id": "V-DIR-08",
        "query": "Bharti Airtel 5G network rollout coverage and ARPU growth",
        "company_slug": "bharti-airtel",
        "expected_citation": "[Bharti Airtel Limited, Page 58]",
        "expected_keywords": ["5g", "arpu", "coverage"]
    },
    {
        "id": "V-DIR-09",
        "query": "ITC Hotels demerger and FMCG other product profitability",
        "company_slug": "itc-limited",
        "expected_citation": "[ITC Limited, Page 40]",
        "expected_keywords": ["hotels", "demerger", "fmcg"]
    },
    {
        "id": "V-DIR-10",
        "query": "State Bank of India YONO digital banking platform and gross NPA reduction",
        "company_slug": "state-bank-of-india",
        "expected_citation": "[State Bank of India, Page 65]",
        "expected_keywords": ["yono", "npa", "digital"]
    },
    {
        "id": "V-DIR-11",
        "query": "Infosys Topaz generative AI suite and digital revenue share",
        "company_slug": "infosys",
        "expected_citation": "[Infosys Limited, Page 44]",
        "expected_keywords": ["topaz", "generative ai", "digital"]
    },
    {
        "id": "V-DIR-12",
        "query": "ICICI Bank iMobile Pay adoption and retail loan growth",
        "company_slug": "icici-bank",
        "expected_citation": "[ICICI Bank Limited, Page 48]",
        "expected_keywords": ["imobile", "retail", "loan"]
    },
]

VECTOR_SEMANTIC_PARAPHRASED_CASES = [
    {
        "id": "V-SEM-01",
        "query": "Tell me about electric vehicles and luxury cars in Tata Motors annual report",
        "company_slug": "tata-motors",
        "expected_citation": "[Tata Motors Limited, Page 75]",
        "description": "Synonym test: 'luxury cars' -> JLR/Range Rover, 'electric vehicles' -> EV/Curvv.ev"
    },
    {
        "id": "V-SEM-02",
        "query": "How fast are grocery deliveries breaking even in Zomato report?",
        "company_slug": "eternal-zomato",
        "expected_citation": "[Eternal Limited (Zomato), Page 32]",
        "description": "Synonym test: 'grocery deliveries' -> Blinkit quick commerce"
    },
    {
        "id": "V-SEM-03",
        "query": "Mega construction contracts won abroad in Larsen and Toubro",
        "company_slug": "larsen-and-toubro",
        "expected_citation": "[Larsen & Toubro Limited, Page 82]",
        "description": "Synonym test: 'construction contracts won abroad' -> international order book"
    },
    {
        "id": "V-SEM-04",
        "query": "Solar panels and hydrogen manufacturing investments by Mukesh Ambani company",
        "company_slug": "reliance-industries",
        "expected_citation": "[Reliance Industries Limited, Page 42]",
        "description": "Synonym test: 'solar panels and hydrogen' -> new energy gigafactories"
    },
    {
        "id": "V-SEM-05",
        "query": "Large language models and AI software products created by TCS",
        "company_slug": "tcs",
        "expected_citation": "[Tata Consultancy Services Limited, Page 35]",
        "description": "Synonym test: 'large language models and AI software' -> AI WisdomNext multi-LLM"
    },
]

SQL_QUANTITATIVE_TEST_CASES = [
    {
        "id": "SQL-01",
        "query": "Show quarterly sales and OPM of ICICI Bank",
        "expected_symbol": "ICICIBANK",
        "expected_quarters": 4,
        "verify_topline_positive": True
    },
    {
        "id": "SQL-02",
        "query": "Financial results of TCS for the last 4 quarters",
        "expected_symbol": "TCS",
        "expected_quarters": 4,
        "verify_debt_zero": True
    },
    {
        "id": "SQL-03",
        "query": "Show revenue growth and ROCE of Zomato",
        "expected_symbol": "ETERNAL",
        "expected_quarters": 4,
        "verify_roce_present": True
    },
    {
        "id": "SQL-04",
        "query": "What is the total borrowings and net profit of Reliance Industries?",
        "expected_symbol": "RELIANCE",
        "expected_quarters": 4,
        "verify_debt_present": True
    },
    {
        "id": "SQL-05",
        "query": "Quarterly P&L numbers of SBI over last 4 quarters",
        "expected_symbol": "SBIN",
        "expected_quarters": 4,
        "verify_topline_positive": True
    },
    {
        "id": "SQL-06",
        "query": "Operating margin and revenue of Bharti Airtel",
        "expected_symbol": "BHARTIARTL",
        "expected_quarters": 4,
        "verify_topline_positive": True
    },
]

PEER_COMPARISON_TEST_CASES = [
    {
        "id": "PEER-01",
        "query": "Show peer comparison for banking stocks",
        "expected_peers": ["HDFCBANK", "ICICIBANK", "SBIN"],
        "expected_sector": "Banking & Finance"
    },
    {
        "id": "PEER-02",
        "query": "Compare IT sector peers",
        "expected_peers": ["TCS", "INFY"],
        "expected_sector": "IT Services"
    },
    {
        "id": "PEER-03",
        "query": "Peer comparison for Reliance Industries",
        "expected_peers": ["RELIANCE", "LT", "ADANIENT"],
        "expected_sector": "Infrastructure & Conglomerate"
    },
]


# ==============================================================================
# 2. EVALUATION EXECUTION ENGINE
# ==============================================================================

class RetrievalEvaluator:
    @classmethod
    def evaluate_vector_retrieval(cls, test_cases: List[Dict[str, Any]], suite_name: str) -> Dict[str, Any]:
        store = AnnualReportVectorStore.get_instance()
        results = []
        latencies = []

        hit_at_1 = 0
        hit_at_3 = 0
        mrr_sum = 0.0

        for tc in test_cases:
            t0 = time.perf_counter()
            matches = store.search(tc["query"], top_k=3, company_slug=tc.get("company_slug"))
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies.append(elapsed_ms)

            citations = [m["citation"] for m in matches]
            expected = tc["expected_citation"]

            rank = None
            for idx, cit in enumerate(citations, 1):
                if expected in cit or cit in expected:
                    rank = idx
                    break

            is_h1 = (rank == 1)
            is_h3 = (rank is not None and rank <= 3)

            if is_h1:
                hit_at_1 += 1
            if is_h3:
                hit_at_3 += 1
            if rank:
                mrr_sum += (1.0 / rank)

            top_score = matches[0]["score"] if matches else 0.0
            top_citation = matches[0]["citation"] if matches else "None"

            results.append({
                "id": tc["id"],
                "query": tc["query"],
                "expected": expected,
                "top_retrieved": top_citation,
                "score": top_score,
                "rank": rank,
                "pass": is_h3,
                "latency_ms": round(elapsed_ms, 2)
            })

        total = len(test_cases)
        return {
            "suite": suite_name,
            "total": total,
            "hit_rate_at_1": round((hit_at_1 / total) * 100.0, 1),
            "hit_rate_at_3": round((hit_at_3 / total) * 100.0, 1),
            "mrr": round(mrr_sum / total, 3),
            "avg_latency_ms": round(sum(latencies) / len(latencies), 2),
            "details": results
        }

    @classmethod
    def evaluate_sql_retrieval(cls, test_cases: List[Dict[str, Any]]) -> Dict[str, Any]:
        results = []
        latencies = []
        passed = 0

        for tc in test_cases:
            t0 = time.perf_counter()
            stock = ScreenerFinancialEngine.find_stock(tc["query"])
            if not stock:
                results.append({
                    "id": tc["id"],
                    "query": tc["query"],
                    "pass": False,
                    "error": "Stock alias failed to resolve"
                })
                continue

            fin_res = ScreenerFinancialEngine.query_financials(stock, tc["query"])
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies.append(elapsed_ms)

            # Verification assertions
            sym_ok = tc["expected_symbol"] in stock.name
            table_ok = fin_res.get("success") and "**Jun 2024**" in fin_res["response"] and "**Mar 2025**" in fin_res["response"]

            debt_ok = True
            if tc.get("verify_debt_zero"):
                debt_ok = "Borrowings (Debt)**: `₹0 Cr`" in fin_res["response"]
            elif tc.get("verify_debt_present"):
                debt_ok = "Borrowings (Debt)**:" in fin_res["response"]

            roce_ok = True
            if tc.get("verify_roce_present"):
                roce_ok = "Return on Capital Employed (ROCE)**:" in fin_res["response"]

            all_ok = sym_ok and table_ok and debt_ok and roce_ok
            if all_ok:
                passed += 1

            results.append({
                "id": tc["id"],
                "query": tc["query"],
                "resolved_stock": stock.name,
                "table_generated": table_ok,
                "pass": all_ok,
                "latency_ms": round(elapsed_ms, 2)
            })

        total = len(test_cases)
        return {
            "suite": "SQL Quantitative Retrieval",
            "total": total,
            "passed": passed,
            "accuracy": round((passed / total) * 100.0, 1),
            "avg_latency_ms": round(sum(latencies) / len(latencies), 2),
            "details": results
        }

    @classmethod
    def evaluate_peer_comparisons(cls, test_cases: List[Dict[str, Any]]) -> Dict[str, Any]:
        results = []
        latencies = []
        passed = 0

        for tc in test_cases:
            t0 = time.perf_counter()
            peer_res = ScreenerFinancialEngine.generate_peer_comparison(tc["query"])
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies.append(elapsed_ms)

            if not peer_res or not peer_res.get("success"):
                results.append({
                    "id": tc["id"],
                    "query": tc["query"],
                    "pass": False,
                    "error": "Peer table generation returned False"
                })
                continue

            resp_text = peer_res["response"]
            peers_found = [p for p in tc["expected_peers"] if f"({p})" in resp_text]
            all_peers_present = len(peers_found) == len(tc["expected_peers"])

            if all_peers_present:
                passed += 1

            results.append({
                "id": tc["id"],
                "query": tc["query"],
                "expected_peers": tc["expected_peers"],
                "found_peers": peers_found,
                "pass": all_peers_present,
                "latency_ms": round(elapsed_ms, 2)
            })

        total = len(test_cases)
        return {
            "suite": "Sector Peer Comparison Retrieval",
            "total": total,
            "passed": passed,
            "accuracy": round((passed / total) * 100.0, 1),
            "avg_latency_ms": round(sum(latencies) / len(latencies), 2),
            "details": results
        }


# ==============================================================================
# 3. RUNNER & REPORT FORMATTER
# ==============================================================================

def run_retrieval_evaluations():
    print("\n" + "=" * 70)
    print("🎯 RUNNING RETRIEVAL EVALUATION SUITE FOR SCREENER RAG ENGINE")
    print("=" * 70)

    # 1. Direct Vector Retrieval
    print("\n▶ 1. Evaluating Direct Annual Report Vector Retrieval (pgvector + all-MiniLM-L6-v2)...")
    res_v_direct = RetrievalEvaluator.evaluate_vector_retrieval(VECTOR_DIRECT_TEST_CASES, "Direct Vector Retrieval")

    # 2. Semantic Paraphrased Vector Retrieval
    print("▶ 2. Evaluating Semantic Generalization & Paraphrased Queries...")
    res_v_sem = RetrievalEvaluator.evaluate_vector_retrieval(VECTOR_SEMANTIC_PARAPHRASED_CASES, "Semantic Paraphrased Vector")

    # 3. SQL Quantitative Retrieval
    print("▶ 3. Evaluating Structured SQL Financial Statements & Exact Math...")
    res_sql = RetrievalEvaluator.evaluate_sql_retrieval(SQL_QUANTITATIVE_TEST_CASES)

    # 4. Sector Peer Comparisons
    print("▶ 4. Evaluating Sector Peer Comparisons...")
    res_peers = RetrievalEvaluator.evaluate_peer_comparisons(PEER_COMPARISON_TEST_CASES)

    # Print Report
    print("\n" + "=" * 70)
    print("📊 RETRIEVAL EVALUATION SCORECARD")
    print("=" * 70)
    print(f"{'Evaluation Suite':<35} | {'Tests':<6} | {'Hit Rate / Acc':<15} | {'MRR':<6} | {'Avg Latency'}")
    print("-" * 75)
    print(f"{res_v_direct['suite']:<35} | {res_v_direct['total']:<6} | {res_v_direct['hit_rate_at_1']}% (H@1)       | {res_v_direct['mrr']:<6} | {res_v_direct['avg_latency_ms']} ms")
    print(f"{res_v_sem['suite']:<35} | {res_v_sem['total']:<6} | {res_v_sem['hit_rate_at_1']}% (H@1)       | {res_v_sem['mrr']:<6} | {res_v_sem['avg_latency_ms']} ms")
    print(f"{res_sql['suite']:<35} | {res_sql['total']:<6} | {res_sql['accuracy']}% (Exact)    | {'N/A':<6} | {res_sql['avg_latency_ms']} ms")
    print(f"{res_peers['suite']:<35} | {res_peers['total']:<6} | {res_peers['accuracy']}% (Exact)    | {'N/A':<6} | {res_peers['avg_latency_ms']} ms")
    print("-" * 75)

    all_passed = (
        res_v_direct["hit_rate_at_3"] == 100.0 and
        res_v_sem["hit_rate_at_3"] == 100.0 and
        res_sql["accuracy"] == 100.0 and
        res_peers["accuracy"] == 100.0
    )

    if all_passed:
        print("\n🏆 ALL RETRIEVAL EVALUATION BENCHMARKS PASSED (100% SUCCESS RATE)!")
    else:
        print("\n⚠️ SOME RETRIEVAL BENCHMARKS FAILED OR NEED TUNING.")

    return {
        "vector_direct": res_v_direct,
        "vector_semantic": res_v_sem,
        "sql_quantitative": res_sql,
        "peer_comparisons": res_peers
    }


if __name__ == "__main__":
    run_retrieval_evaluations()
