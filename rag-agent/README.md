# FreeFinance Document Assistant — Basic Version

This is a standalone browser assistant service and Chrome side panel. It does not read FreeFinance accounts, watchlists, platform databases, or the simulated exchange. This first version has one document mode: approved fixed company information plus SEBI investor education. It has no agentic web research.

## Included sources and scope

PDF source copies are kept under `data/sources/`. `data/sources/manifest.json` is the ingestion allowlist and records each official source, fiscal year, and pages allowed into search. Annual reports are retained as source copies, but only listed pages are indexed. Financial results, live/historical prices, news, targets, and recommendations are outside scope. Company report lines containing obvious currency/financial-unit/percentage figures are also filtered from the indexed copy; the original PDF remains unchanged.

The initial companies are Reliance Industries, Adani Enterprises, and HDFC Bank. The knowledge base also includes SEBI's English Financial Education Booklet. Answers quote matching passages and cite document page numbers. If no matching evidence is found, the service abstains. This is local sparse TF-IDF lexical retrieval, not a dense neural embedding model and not LLM-generated prose.

P/E is handled by deterministic arithmetic using only share price and EPS supplied in the question. The approved formula definition is stored in `backend/assistant/formulas/catalog.json`; no live quote is requested. If required inputs are missing or invalid, the assistant asks for them or reports the calculation limitation.

## Ingestion and search layout

```text
rag-agent/
├── data/
│   ├── sources/manifest.json        # Source metadata and approved PDF pages
│   ├── sources/company/             # Original annual-report PDFs
│   ├── sources/education/           # Original education PDFs
│   └── index/                       # Generated local chunks and sparse index
└── backend/assistant/
    ├── ingestion/                   # PDF extraction, page allowlisting, chunking, index build
    ├── search/                      # Local sparse retrieval
    └── formulas/                    # Human-reviewed formula definitions
```

From `rag-agent/`, build the index in the backend container:

```sh
docker compose run --rm rag-agent-backend python manage.py ingest_documents
```

The command writes `data/index/chunks.json` and `data/index/search.json`. Re-run it after changing the manifest or replacing a source PDF. The source copies remain in place so later freshness/version work can be added without losing the original documents.

## Run the service and extension

From this directory:

```sh
docker compose up --build
```

The local API is `http://localhost:8010/api/assistant/chat/`. Build the extension from `frontend/` with `npm install` and `npm run build`, then load `frontend/dist` through `chrome://extensions` with Developer mode enabled.

This prototype is for local development. It has no authentication or production hardening. The assistant does not give personalized investment advice.
