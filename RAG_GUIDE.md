# 🧠 FreeFinance Screener RAG Engine — Quick Guide

> The comprehensive technical documentation, architecture diagrams, database schemas, formula catalog, and evaluation benchmarks for the Screener RAG engine have been compiled into **[`backend/rag/README.md`](./backend/rag/README.md)**.

---

### Quick Highlights

1. **Dual-Store Architecture**:
   - **PostgreSQL (`StockFinancialStatement`)**: Structured 4-quarter P&L, balance sheets, and capital ratios for all 12 stocks. Exact math, zero hallucinations.
   - **PostgreSQL `pgvector` (`StockAnnualReportChunk`)**: 384-dimensional dense neural embeddings (`sentence-transformers/all-MiniLM-L6-v2`) with HNSW cosine index for official Annual Report qualitative disclosures.

2. **Formula Engine & Dynamic SQL**:
   - Fixed approved formulas: P/E Ratio, Net Profit Margin %, Debt-to-Annual Profit Multiple, Margin Spread (Delta).
   - Guarded Dynamic Text-to-SQL: Read-only `SELECT` validator with `NULLIF(..., 0)` zero-division protection.

3. **Benchmark Scorecard**:
   - **33/33 Tests Passed (100% Pass Rate)**
   - **Vector Hit Rate @ 1 = 100%**
   - **Vector MRR = 1.0**
   - **Average Latency = 31ms**

For full details, SQL query examples, schema diagrams, and evaluation instructions, read:
👉 **[backend/rag/README.md](./backend/rag/README.md)**
