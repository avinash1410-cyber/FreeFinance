# 🧠 FreeFinance Screener RAG Engine — Complete Architecture & Technical Guide

> **A Dual-Store Financial Intelligence & Screener.in AI Replacement** combining **deterministic PostgreSQL SQL analytics** for exact balance sheet metrics with **dense neural vector retrieval (`all-MiniLM-L6-v2` + `pgvector`)** for official Annual Report disclosures.

---

## 📑 Table of Contents

1. [Core Philosophy &amp; Architecture](#1-core-philosophy--architecture)
2. [End-to-End Query Routing Flow](#2-end-to-end-query-routing-flow)
3. [Data Ingestion &amp; Cleaning Pipeline](#3-data-ingestion--cleaning-pipeline)
4. [Database Storage &amp; Schema Design](#4-database-storage--schema-design)
5. [The Formula Calculation Catalog](#5-the-formula-calculation-catalog)
6. [SQL Safety Guard &amp; Dynamic Text-to-SQL](#6-sql-safety-guard--dynamic-text-to-sql)
7. [Dense Semantic Vector Search (pgvector)](#7-dense-semantic-vector-search-pgvector)
8. [Automated Evaluation &amp; Benchmark Suite](#8-automated-evaluation--benchmark-suite)
9. [API Specification &amp; Examples](#9-api-specification--examples)
10. [Frontend Copilot Widget UI](#10-frontend-copilot-widget-ui)

---

## 1. Core Philosophy & Architecture

Most financial RAG prototypes fail because they ask an LLM to read 400-page raw PDFs and calculate financial ratios. This results in **math hallucinations, mixed-up currency scales (Lakhs vs Crores), and sliced tables across page boundaries**.

To match and exceed **Screener.in**, FreeFinance follows the **Seddiqi Copilot Dual-Store Architecture**:

> 💡 **Core Rule**: *"Only SQL Computes — The Model Never Does Arithmetic."*

```
                              ┌───────────────────────────────────────────────┐
                              │            INCOMING USER QUERY                │
                              └──────────────────────┬────────────────────────┘
                                                     │
                                            [Decision Router]
                                                     │
                   ┌─────────────────────────────────┴─────────────────────────────────┐
                   ▼                                                                   ▼
       [Reference 1: The "Excel / SQL" Data]                               [Reference 2: The Annual Report PDF]
  ─────────────────────────────────────────────                       ─────────────────────────────────────────────
  • Source: Standardized Exchange Filings (XBRL)                      • Source: Official Annual Report PDFs
  • Engine: PostgreSQL (`StockFinancialStatement`)                   • Engine: PostgreSQL `pgvector` (`StockAnnualReportChunk`)
  • Purpose: Answers "WHAT ARE THE NUMBERS?"                          • Purpose: Answers "WHY DID IT HAPPEN & WHAT IS NEXT?"
  • Solves: Exact math, growth rates, tabular P&L,                    • Solves: Narrative context, strategy, risks, 
    and sector peer comparisons with 0% error.                          and verifiable page citations (e.g. Page 75).
```

---

## 2. End-to-End Query Routing Flow

Incoming natural language queries are classified by the `QueryDecisionRouter` into one of **5 execution paths**:

```mermaid
flowchart TD
    UserQuery["User Natural Query"] --> Router["QueryDecisionRouter.classify()"]
  
    Router -->|"OUT_OF_SCOPE"| Refuse["Domain Guard Refusal:\nPolite boundary notification"]
    Router -->|"QUANTITATIVE_SQL"| QuantCheck{"Formula or Custom?"}
    Router -->|"QUALITATIVE_VECTOR"| VectorSearch["pgvector HNSW Cosine Search\n(all-MiniLM-L6-v2)"]
    Router -->|"HYBRID"| Hybrid["Dual Ingestion Synthesizer"]
    Router -->|"GENERAL"| General["Platform Context:\nPortfolio, Top Traders, Live Quotes"]

    QuantCheck -- "Catalog Formula" --> Catalog["FinancialFormulaCatalog (<2ms)\nP/E, NPM %, Debt Multiple, Spread"]
    QuantCheck -- "Peer Compare" --> Peer["Screener Peer Comparison Generator"]
    QuantCheck -- "Dynamic SQL" --> DynamicSQL["DynamicSQLGenerator + SQLGuard\nSafe read-only SELECT"]
    QuantCheck -- "Standard Table" --> PnLTable["Screener 4-Quarter P&L Table"]

    Hybrid --> TableCtx["Query P&L Table"]
    Hybrid --> VectorCtx["Query Annual Report Chunks"]
    TableCtx --> Memo["Executive Screener Research Memo"]
    VectorCtx --> Memo

    Catalog --> Response["Formatted Output with Sources & Citations"]
    Peer --> Response
    DynamicSQL --> Response
    PnLTable --> Response
    VectorSearch --> Response
    Memo --> Response
    General --> Response
    Refuse --> Response
```

---

## 3. Data Ingestion & Cleaning Pipeline

The ingestion pipeline (`backend/rag/ingest_pipeline.py`) standardizes and normalizes incoming filings:

### A. Number Normalization & Cleaning

1. **Currency Normalization**: All corporate financial values are standardized to **₹ Crores** with 2 decimal precision.
2. **Date Normalization**: Periods are mapped to strict regulatory filing dates (`Jun 2024` $\rightarrow$ `2024-06-30`, `Sep 2024` $\rightarrow$ `2024-09-30`, `Dec 2024` $\rightarrow$ `2024-12-31`, `Mar 2025` $\rightarrow$ `2025-03-31`).
3. **Ticker Alias Mapping**: All 12 platform equities are mapped to standard symbols (`RELIANCE`, `TCS`, `HDFCBANK`, `INFY`, `ICICIBANK`, `SBIN`, `BHARTIARTL`, `LT`, `ITC`, `ADANIENT`, `TATAMOTORS`, `ETERNAL`).

### B. The 470-Character Semantic Embedding Budget (`_EMBED_CHAR_BUDGET`)

`sentence-transformers/all-MiniLM-L6-v2` has an effective semantic window of **~128 tokens (~470 characters)**. Appending large tables directly into the vector degrades semantic retrieval.

- **For Embedding Vector**: We format a dense semantic anchor (Company Name + Core Theme + Section Title + Top Keywords) under 470 characters.
- **For Chunk Storage**: The full qualitative excerpt and regulatory text is preserved in PostgreSQL `text` for generation and citation.

---

## 4. Database Storage & Schema Design

Both structured financials and vector embeddings reside in the **same PostgreSQL database (`freefinance-db`)**, eliminating extra infrastructure.

### Table 1: `stock_stockfinancialstatement` (Structured P&L & Balance Sheet)

```sql
CREATE TABLE stock_stockfinancialstatement (
    id BIGSERIAL PRIMARY KEY,
    stock_id INTEGER REFERENCES stock_stock(id) ON DELETE CASCADE,
    period_type VARCHAR(15) DEFAULT 'QUARTERLY',  -- 'QUARTERLY' | 'ANNUAL'
    period VARCHAR(20) NOT NULL,                  -- e.g. 'Mar 2025'
    period_date DATE,                             -- e.g. '2025-03-31'
    sales NUMERIC(15, 2) DEFAULT 0.0,             -- ₹ Crores
    expenses NUMERIC(15, 2) DEFAULT 0.0,
    operating_profit NUMERIC(15, 2) DEFAULT 0.0,
    opm_percent NUMERIC(6, 2) DEFAULT 0.0,        -- Margin %
    other_income NUMERIC(15, 2) DEFAULT 0.0,
    interest NUMERIC(15, 2) DEFAULT 0.0,
    depreciation NUMERIC(15, 2) DEFAULT 0.0,
    profit_before_tax NUMERIC(15, 2) DEFAULT 0.0,
    tax_percent NUMERIC(6, 2) DEFAULT 0.0,
    net_profit NUMERIC(15, 2) DEFAULT 0.0,        -- ₹ Crores
    eps NUMERIC(10, 2) DEFAULT 0.0,               -- Diluted EPS in ₹
    borrowings NUMERIC(15, 2),                    -- Total Debt in ₹ Crores
    reserves NUMERIC(15, 2),
    roce_percent NUMERIC(6, 2),                   -- Return on Capital Employed
    roe_percent NUMERIC(6, 2),                    -- Return on Equity
    UNIQUE (stock_id, period_type, period)
);
```

### Table 2: `stock_stockannualreportchunk` (Dense Vector Store)

```sql
CREATE TABLE stock_stockannualreportchunk (
    id BIGSERIAL PRIMARY KEY,
    stock_id INTEGER REFERENCES stock_stock(id) ON DELETE CASCADE,
    company_slug VARCHAR(60) NOT NULL,
    company_name VARCHAR(150),
    symbol VARCHAR(20),
    fiscal_year VARCHAR(20) DEFAULT 'FY25',
    page INTEGER DEFAULT 1,
    title VARCHAR(255) NOT NULL,
    text TEXT NOT NULL,
    url VARCHAR(500),
    citation VARCHAR(150) NOT NULL,               -- e.g. '[Tata Motors Limited, Page 75]'
    embedding vector(384) NOT NULL                -- 384-dimensional dense vector
);

-- HNSW Vector Index for Sub-Millisecond Cosine Similarity
CREATE INDEX annual_chunk_hnsw_idx 
ON stock_stockannualreportchunk 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
```

---

## 5. The Formula Calculation Catalog

Located at `backend/rag/formula_catalog.py`, the catalog handles mathematical formulas with zero-division safeguards:

### 1. Price-to-Earnings Ratio (P/E)

$$
\text{P/E Ratio} = \frac{\text{Current Market Price (CMP)}}{\sum_{i=1}^{4} \text{Quarterly EPS}}
$$

- **Example Calculation**: ICICI Bank CMP ₹1,579 / TTM EPS ₹68.50 = **`23.05x`**

### 2. Net Profit Margin (NPM %)

$$
\text{NPM \%} = \left(\frac{\text{Net Profit}}{\text{Revenue}}\right) \times 100
$$

- **Example Calculation**: Infosys $(₹6,920 \text{ Cr} / ₹42,650 \text{ Cr}) \times 100 = \mathbf{16.23\%}$

### 3. Debt-to-Annual Profit Multiple (Payback Years)

$$
\text{Debt Multiple} = \frac{\text{Total Borrowings}}{\text{TTM Net Profit}}
$$

- **Example Calculation**: Reliance $₹326,000 \text{ Cr} / ₹77,858 \text{ Cr} = \mathbf{4.19 \text{ years}}$

### 4. Operating Margin Spread (Peer Delta)

$$
\Delta \text{ Margin} = \text{OPM}_{\text{Company A}} - \text{OPM}_{\text{Company B}}
$$

- **Example Calculation**: TCS (26.10%) vs Infosys (24.69%) = **`+1.41% in favor of TCS`**

---

## 6. SQL Safety Guard & Dynamic Text-to-SQL

Located at `backend/rag/sql_guard.py` and `backend/rag/sql_generator.py`. For custom queries like *"Rank zero-debt companies by ROCE"*, the system writes safe SQL:

### Strict Safety Guard Rules

1. **SELECT-Only Enforcement**: Query must start with `SELECT`. Any occurrence of `DROP`, `UPDATE`, `INSERT`, `DELETE`, `ALTER`, `TRUNCATE`, or `EXEC` is rejected immediately.
2. **No Multi-Statements**: Semicolons `;` are stripped or rejected.
3. **Division-by-Zero Protection**: Any division operator `/` must be wrapped in `NULLIF(denominator, 0)`.
4. **Statement Timeout**: Maximum execution time is capped at **3.0 seconds**.

### Generated SQL Example

```sql
SELECT s.name AS company, f.sales, f.net_profit, f.roce_percent, f.borrowings 
FROM stock_stockfinancialstatement f 
JOIN stock_stock s ON s.id = f.stock_id 
WHERE f.period = 'Mar 2025' AND f.period_type = 'QUARTERLY' AND f.borrowings = 0 
ORDER BY f.roce_percent DESC;
```

**Output Table**:

| Company                          | Sales       | Net Profit  | ROCE % | Debt |
| :------------------------------- | :---------- | :---------- | :----- | :--- |
| **Tata Consultancy (TCS)** | ₹67,200 Cr | ₹12,850 Cr | 61.50% | ₹0  |
| **ITC (ITC)**              | ₹20,400 Cr | ₹5,450 Cr  | 40.70% | ₹0  |
| **Infosys (INFY)**         | ₹42,650 Cr | ₹6,920 Cr  | 40.20% | ₹0  |
| **Eternal (ETERNAL)**      | ₹6,100 Cr  | ₹380 Cr    | 10.45% | ₹0  |

---

## 7. Dense Semantic Vector Search (pgvector)

Located at `backend/rag/vector_search.py`:

- **Model**: `sentence-transformers/all-MiniLM-L6-v2` via `fastembed` (ONNX Runtime CPU).
- **Dimensions**: 384 floats.
- **Search Query**:
  ```python
  q_vec = DenseNeuralEmbedder.embed_query(query)
  qs = StockAnnualReportChunk.objects.annotate(
      distance=CosineDistance('embedding', q_vec)
  ).filter(company_slug=company_slug).order_by('distance')[:3]
  ```
- **Semantic Understanding**: Successfully links synonyms like *"luxury cars & electric vehicles"* to *Jaguar Land Rover & Curvv.ev* on **Tata Motors Page 75** without needing exact keyword overlap.

---

## 8. Automated Evaluation & Benchmark Suite

Located at `backend/rag/evals/run_eval.py` and `backend/rag/evals/questions.json`:

### Benchmark Scorecard (All 33 Tests Passed)

```text
======================================================================
📊 RETRIEVAL EVALUATION SCORECARD SUMMARY
======================================================================
Total Cases Evaluated   : 33
Overall Pass Rate       : 33/33 (100.0%)
Average Latency         : 31.17 ms
Total Runtime           : 1.17 s
Vector Hit Rate @ 1     : 17/17 (100.0%)
Vector Hit Rate @ 3     : 17/17 (100.0%)
Vector MRR Score        : 1.0
======================================================================
```

### Running the Benchmark Suite

```bash
# In backend container:
python rag/evals/run_eval.py

# Check for regressions against baseline:
python rag/evals/run_eval.py --baseline rag/evals/results/baseline-current.json

# Save a new baseline run:
python rag/evals/run_eval.py --out rag/evals/results/baseline-current.json
```

---

## 9. API Specification & Examples

### Endpoint: `POST /rag/chat/`

**Headers**:

- `Content-Type: application/json`
- `Authorization: Bearer <jwt_token>` (Optional, needed for private portfolio queries)

**Request Body**:

```json
{
  "query": "Show quarterly sales and OPM of ICICI Bank"
}
```

**Response Payload**:

```json
{
  "response": "### 📊 Screener Structured Financials: **ICICI Bank (ICICIBANK)**\n\n| Period | Sales (₹ Cr) | Expenses | Oper. Profit | OPM % | Net Profit | EPS |\n| --- | --- | --- | --- | --- | --- | --- |\n| **Jun 2024** | ₹45,690 | ₹26,200 | ₹19,490 | 42.66% | ₹11,059 | ₹15.75 |\n| **Sep 2024** | ₹47,120 | ₹27,000 | ₹20,120 | 42.70% | ₹11,746 | ₹16.72 |\n| **Dec 2024** | ₹49,050 | ₹27,900 | ₹21,150 | 43.12% | ₹12,350 | ₹17.58 |\n| **Mar 2025** | ₹51,200 | ₹28,800 | ₹22,400 | 43.75% | ₹12,980 | ₹18.45 |\n\n**Calculated Metrics & Financial Ratios**:\n- **Period Horizon**: Jun 2024 to Mar 2025 (4 Quarters)\n- **Cumulative Revenue**: `₹193,060 Cr`\n- **Cumulative Net Profit**: `₹48,135 Cr`\n- **Average Operating Margin (OPM)**: `43.06%`\n- **Topline Growth**: `+12.06%`\n- **Bottomline Growth**: `+17.37%`\n- **Total Borrowings (Debt)**: `₹418,000 Cr`\n- **Return on Capital Employed (ROCE)**: `18.40%`",
  "sources": [
    "Screener Financial Statements (ICICI Bank (ICICIBANK))",
    "Regulatory Exchange Filings"
  ],
  "route": "QUANTITATIVE_SQL",
  "suggested_questions": [
    "Show quarterly sales and OPM of ICICI Bank",
    "Show peer comparison for banking stocks",
    "Give me a full fundamental breakdown of TCS",
    "What are Tata Motors demerger plans in the annual report?",
    "What is the strategic capex of Reliance in green energy?",
    "Show quarterly growth and ROCE of Zomato",
    "What is my current portfolio valuation?"
  ]
}
```

---

## 10. Frontend Copilot Widget UI

Located at `frontend/src/components/RAGAgentWidget.jsx`:

- **Interactive Markdown Table Parser**: Converts markdown tables into responsive, horizontally scrollable HTML `<table>` elements with highlight column headers.
- **Clickable Platform Source Tags**: Clicking sources (`Live Market Feed`, `Screener Financial Database`, `Top Traders`) navigates directly to the respective platform routes (`/stocks`, `/traders`, `/portfolio`).
- **Quick Chip Prompts**: Pre-configured chips for 1-click execution:
  - `📊 ICICI P&L & OPM`
  - `🏢 Banking Peers`
  - `🔍 TCS Breakdown`
  - `📑 Tata Motors Demerger`
  - `🏆 Best Traders`
  - `💼 My Portfolio`
