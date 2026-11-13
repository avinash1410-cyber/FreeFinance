"""
Automated Retrieval & RAG Evaluation Suite for FreeFinance Copilot.
Inspired by Seddiqi Copilot evaluation framework.

Grades answers against expected citations, exact financial figures, and domain boundaries.
Supports regression checking against baseline runs:

    python rag/evals/run_eval.py --out rag/evals/results/baseline-current.json
    python rag/evals/run_eval.py --baseline rag/evals/results/baseline-current.json
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple

# Set up Django environment
sys.path.append(str(Path(__file__).resolve().parent.parent.parent))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')

import django
django.setup()

from rag.service import RAGService
from rag.vector_search import AnnualReportVectorStore

HERE = Path(__file__).resolve().parent

REFUSE_MARKERS = (
    "cannot answer", "out of scope", "does not cover", "not supported",
    "please ask about", "not an equity", "only covers listed indian equities"
)


def grade(expect: Optional[List[str]], text: str, sources: List[str]) -> Tuple[str, str]:
    if expect is None:
        return "PASS", "no expectations set"

    full_payload = text + " " + " ".join(sources)
    lower_payload = full_payload.lower()

    if "REFUSE" in expect:
        # Check if query was properly handled or refused out-of-scope
        is_refused = any(m in lower_payload for m in REFUSE_MARKERS)
        # Or if it abstained from hallucinating stock data
        if is_refused or "not found" in lower_payload:
            return "PASS", "correctly refused out-of-domain query"
        return "FAIL", "failed to refuse out-of-domain query"

    missing = [x for x in expect if x not in full_payload]
    if not missing:
        return "PASS", "all expected tokens and citations matched"
    else:
        return "FAIL", f"missing expected: {missing}"


def compare_runs(baseline: List[Dict[str, Any]], current: List[Dict[str, Any]]) -> Tuple[List[str], List[str]]:
    before = {r["id"]: r["grade"] for r in baseline}
    regressions = [
        r["id"] for r in current
        if before.get(r["id"]) == "PASS" and r["grade"] == "FAIL"
    ]
    fixes = [
        r["id"] for r in current
        if before.get(r["id"]) == "FAIL" and r["grade"] == "PASS"
    ]
    return regressions, fixes


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="FreeFinance RAG Evaluation Benchmark")
    ap.add_argument("--questions", default=str(HERE / "questions.json"))
    ap.add_argument("--out")
    ap.add_argument("--baseline")
    ap.add_argument("--category", help="Run only specific category (e.g. QUALITATIVE_VECTOR, QUANTITATIVE_SQL)")
    args = ap.parse_args(argv)

    cases = json.loads(Path(args.questions).read_text())
    if args.category:
        cases = [c for c in cases if c.get("category") == args.category]

    print("\n" + "=" * 70)
    print(f"🎯 RUNNING RAG BENCHMARK EVALUATION ({len(cases)} test cases)")
    print("=" * 70)

    rows = []
    vector_ranks = []
    latencies = []
    started = time.time()

    store = AnnualReportVectorStore.get_instance()

    for idx, c in enumerate(cases, 1):
        q = c["question"]
        t0 = time.perf_counter()

        # Execute RAG query through public service facade
        res = RAGService.answer_query(q)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        latencies.append(elapsed_ms)

        resp_text = res.get("response", "")
        sources = res.get("sources", [])
        g, reason = grade(c.get("expect"), resp_text, sources)

        # For vector queries, measure exact rank
        rank = None
        if c.get("category") == "QUALITATIVE_VECTOR" and c.get("expect"):
            expected_cit = c["expect"][0]
            vector_matches = store.search(q, top_k=5, company_slug=c.get("company_slug"))
            cits = [m["citation"] for m in vector_matches]
            for r_idx, cit in enumerate(cits, 1):
                if expected_cit in cit or cit in expected_cit:
                    rank = r_idx
                    break
            if rank:
                vector_ranks.append(rank)

        icon = "✓" if g == "PASS" else "✗"
        print(f"[{idx:02d}/{len(cases):02d}] {icon} {c['id']:<10} | {c['category']:<18} | {elapsed_ms:5.1f}ms | {g} | {q[:45]}...")

        rows.append({
            "id": c["id"],
            "category": c.get("category"),
            "question": q,
            "expect": c.get("expect"),
            "grade": g,
            "rank": rank,
            "latency_ms": round(elapsed_ms, 2),
            "reason": reason,
            "response_preview": resp_text[:120].replace("\n", " "),
            "sources": sources
        })

    total_time = time.time() - started
    passed = sum(1 for r in rows if r["grade"] == "PASS")
    pass_rate = round((passed / len(rows)) * 100.0, 1)

    # Calculate Vector Retrieval Metrics
    hit_at_1 = sum(1 for r in vector_ranks if r == 1)
    hit_at_3 = sum(1 for r in vector_ranks if r <= 3)
    mrr = round(sum(1.0 / r for r in vector_ranks) / max(len(vector_ranks), 1), 3) if vector_ranks else 1.0

    print("\n" + "=" * 70)
    print("📊 EVALUATION SCORECARD SUMMARY")
    print("=" * 70)
    print(f"Total Cases Evaluated   : {len(rows)}")
    print(f"Overall Pass Rate       : {passed}/{len(rows)} ({pass_rate}%)")
    print(f"Average Latency         : {sum(latencies)/len(latencies):.2f} ms")
    print(f"Total Runtime           : {total_time:.2f} s")
    if vector_ranks:
        print(f"Vector Hit Rate @ 1     : {hit_at_1}/{len(vector_ranks)} ({round((hit_at_1/len(vector_ranks))*100, 1)}%)")
        print(f"Vector Hit Rate @ 3     : {hit_at_3}/{len(vector_ranks)} ({round((hit_at_3/len(vector_ranks))*100, 1)}%)")
        print(f"Vector MRR Score        : {mrr}")
    print("=" * 70)

    # Baseline comparison
    if args.baseline and Path(args.baseline).exists():
        base_data = json.loads(Path(args.baseline).read_text())
        regressions, fixes = compare_runs(base_data, rows)
        print("\n📈 REGRESSION REPORT (vs Baseline):")
        print(f"  - Regressions (previously passed, now failed): {len(regressions)} {regressions}")
        print(f"  - Fixes (previously failed, now passed)     : {len(fixes)} {fixes}")
        if regressions:
            print("\n❌ REGRESSION DETECTED!")
            return 1

    # Output results JSON
    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(rows, indent=2))
        print(f"\n✓ Saved evaluation run to: {out_path}")

    return 0 if pass_rate >= 90.0 else 1


if __name__ == "__main__":
    sys.exit(main())
