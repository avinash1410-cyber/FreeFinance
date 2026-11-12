# Browser RAG Extension MVP Implementation Plan

> **Scope update (2026-11-12):** This earlier plan describes Quick/Research modes, page analysis, and watchlists. The implemented basic version deliberately uses only approved local PDFs (Reliance Industries, Adani Enterprises, HDFC Bank, and SEBI education) with a single document-answer mode. See [`rag-agent/README.md`](../../../rag-agent/README.md) for the active implementation scope and ingestion workflow. Agentic web research, page context, and watchlists remain deferred.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first Chrome browser extension RAG assistant with an assistant-owned finance knowledge base, Quick and Research modes, a configured stock list, and user-created assistant watchlists.

**Architecture:** A React/TypeScript Manifest V3 extension provides the cross-site side panel and a user-invoked page-context entry point. It calls an independent Django REST Framework service under `rag-agent/backend`, separate from the FreeFinance backend. The prototype does not use FreeFinance models or the dummy exchange. PostgreSQL/pgvector, Redis/Celery, an LLM, full article fetching, and independent market data remain future design options, not implemented features.

**Tech Stack:** Chrome Extension Manifest V3; React + TypeScript + Vite; existing Django REST Framework backend; PostgreSQL 15 + pgvector; existing Redis and Celery; Python; provider adapters for embeddings, LLM, search, and market data.

**Spec:** `docs/superpowers/specs/2026-11-12-rag-market-research-agent-design.md`

## First prototype scope

The first local version is implemented as a thin vertical slice: a Chrome side panel, assistant-local browser watchlist, a separate Django endpoint, a small assistant-owned finance guide, extractive summaries only after explicit page analysis, Google News RSS headline search, and P/E arithmetic only from values the user supplies. It intentionally does not add pgvector, a paid LLM, market quotes, full-article extraction, or background Celery jobs until those providers and deployment requirements are chosen.

The follow-up tasks below remain the roadmap for turning this prototype into the full RAG and agentic research system.

## Global Constraints

- The extension must not query FreeFinance portfolio, orders, stock models, account models, or dummy exchange for answer evidence.
- The starter stock universe is the ticker/name list shown on the stocks screen; the assistant uses ticker identity only and fetches all financial evidence independently.
- User-created watchlists belong to the assistant and are not read from FreeFinance watchlist tables.
- Quick Answer must not call web search or live market-data tools; stale or missing data is labeled and Research mode is offered.
- Research mode uses a bounded tool loop and returns source URLs, publisher/title, publication date when present, and retrieval time.
- The extension only sends page content after an explicit user action.
- No order placement, brokerage connection, or personalized buy/sell/hold instruction is included.
- Keep all provider keys in backend environment configuration; never bundle keys into the extension.
- Keep the current backend framework, but do not expose the existing Django 4.0.1/Python 3.9 runtime publicly without a separate supported-runtime upgrade.

## Review Focus

- Ambiguous ticker/company or exchange name must trigger clarification rather than silently selecting a different security.
- Unsupported symbols must receive an honest coverage message; users may add a resolved ticker to an assistant watchlist.
- Quick mode must not silently invoke web search, a live quote provider, or the FreeFinance dummy exchange.
- Missing provider credentials, timeouts, empty results, and conflicting pages must return an explicit limitation rather than a made-up answer.
- Extension page text must only be sent after an explicit user action and must not include hidden form values or account credentials.

## System Architecture

The extension is the user-facing assistant across websites. A standalone Django deployment in `rag-agent/backend` hosts its isolated API, independently of the FreeFinance backend. It uses its own curated knowledge, Google News headline search, and browser-local watchlist; it does not use FreeFinance portfolio, trading, stock, watchlist, or dummy-exchange data.

```mermaid
flowchart LR
    User[User]
    subgraph Browser[Chrome browser]
        SidePanel[React side panel\nQuick / Research]
        Watchlists[Assistant watchlists\nextension local storage]
        Page[Current website]
        PageAction[Explicit Analyze this page action]
        Page --> PageAction --> SidePanel
        SidePanel <--> Watchlists
    end

    subgraph Backend[Standalone Django service :8010]
        API[POST /api/assistant/chat/]
        Resolve[Mode and stock resolver]
        Quick[Keyword retrieval from static guide]
        Research[Google News RSS headlines]
        Calc[P/E from user-provided values]
        Compose[Response, citations, limitations]
        API --> Resolve
        Resolve --> Quick
        Resolve --> Research
        Resolve --> Calc
        Quick --> Compose
        Research --> Compose
        Calc --> Compose
    end

    subgraph CurrentSources[Current prototype sources]
        Search[Google News RSS]
        Guide[Assistant-owned static finance guide]
        PageExcerpt[User-approved visible page text]
    end

    User --> SidePanel
    SidePanel <-->|HTTPS: question, mode, selected symbols,\noptional user-approved page excerpt| API
    Research --> Search
    Quick --> Guide
    PageAction --> PageExcerpt
    PageExcerpt --> API
    Compose --> API

    subgraph Excluded[Outside assistant evidence boundary]
        Platform[FreeFinance portfolio, orders, stocks,\nwatchlists, and dummy exchange]
    end
    Platform -. not queried .-x API
```

**Request path today:** Quick mode searches the small static guide using keyword matching. Research mode searches Google News RSS and returns headlines, without opening articles. P/E is calculated only from user-provided values. Page text is included only after the user invokes page analysis. Persistent vector retrieval, an LLM, full web research, and market-data integrations are future work.

---

### Task 1: Chrome extension shell

**Files:**
- Create: `rag-agent/frontend/package.json`
- Create: `rag-agent/frontend/tsconfig.json`
- Create: `rag-agent/frontend/vite.config.ts`
- Create: `rag-agent/frontend/index.html`
- Create: `rag-agent/frontend/src/manifest.ts`
- Create: `rag-agent/frontend/src/background/serviceWorker.ts`
- Create: `rag-agent/frontend/src/sidepanel/main.tsx`
- Create: `rag-agent/frontend/src/sidepanel/SidePanel.tsx`
- Create: `rag-agent/frontend/src/content/pageLauncher.ts`
- Create: `rag-agent/frontend/src/shared/messages.ts`
- Create: `rag-agent/frontend/src/shared/storage.ts`
- Create: `rag-agent/frontend/src/sidepanel/SidePanel.test.tsx`

**Interfaces:**
- Produces: a Manifest V3 package with a React side panel, toolbar action, typed runtime messages, and assistant-local watchlist storage.
- Page context is sent only from an explicit side-panel action; extension permissions use the minimum scope needed and optional host access where possible.

- [ ] **Step 1: Write failing UI tests** for the initial mode state, switching Quick/Research mode, unsupported-stock feedback, and watchlist add/remove behavior.
- [ ] **Step 2: Run the extension tests and confirm they fail** because the side panel and state handling do not exist.
- [ ] **Step 3: Build the minimal React/TypeScript MV3 side panel** with Quick Answer as the initial mode, a Research mode control, stock selector, watchlist controls, and an explicit “Analyze this page” action.
- [ ] **Step 4: Add manifest, worker, messages, and storage** so toolbar opening, side-panel lifetime, selected ticker context, and assistant-owned local watchlists are separated from the page script.
- [ ] **Step 5: Run the UI tests and production extension build**; verify the generated package has a Manifest V3 service worker and no provider secrets.

### Task 2: Independent Django assistant boundary

**Files:**
- Create: `rag-agent/backend/assistant/__init__.py`
- Create: `rag-agent/backend/assistant/apps.py`
- Create: `rag-agent/backend/assistant/urls.py`
- Create: `rag-agent/backend/assistant/views.py`
- Create: `rag-agent/backend/assistant/serializers.py`
- Create: `rag-agent/backend/assistant/services/__init__.py`
- Modify: `backend/back/settings.py`
- Modify: `backend/back/urls.py`
- Create: `rag-agent/backend/assistant/tests/test_api.py`

**Interfaces:**
- Consumes: JSON `{query, mode, selected_symbols, page_context}`.
- Produces: `POST /api/assistant/chat/` returning `{response, mode, citations, calculations, data_status, limitations}`.
- This route must not call the existing `rag.RAGService`, `stock.models`, `account.models`, `order.models`, or `watchlist.models`.

- [ ] **Step 1: Write failing API tests** for empty query rejection, valid mode validation, response schema, and isolation from FreeFinance data services.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Implement the new Django app and serializer validation** with explicit `quick`/`research` modes and maximum request/page-context lengths.
- [ ] **Step 4: Add route registration and CORS/auth policy** for the extension. Start with local development origins and avoid exposing debug settings as production defaults.
- [ ] **Step 5: Run targeted Django tests and `manage.py check`;** verify the old `/rag/chat/` route remains untouched.

### Task 3: Assistant-owned knowledge and vector retrieval

**Files:**
- Modify: `docker-compose.yml`
- Modify: `backend/requirements.txt`
- Modify: `rag-agent/backend/assistant/models.py`
- Create: `rag-agent/backend/assistant/migrations/0001_initial.py`
- Create: `rag-agent/backend/assistant/retrieval/chunking.py`
- Create: `rag-agent/backend/assistant/retrieval/embedder.py`
- Create: `rag-agent/backend/assistant/retrieval/pgvector_store.py`
- Create: `rag-agent/backend/assistant/management/commands/ingest_assistant_knowledge.py`
- Create: `rag-agent/backend/assistant/tests/test_retrieval.py`

**Interfaces:**
- `KnowledgeChunk` records source title, URL/identifier, source type, body, chunk order, embedding, publication/update date, and ingestion time.
- `retrieve_knowledge(query: str, limit: int = 5) -> list[RetrievedChunk]` returns assistant-owned chunks with citation metadata.
- Only reviewed finance explainers and formula references are loaded initially; no FreeFinance database rows or dummy exchange values are ingested.

- [ ] **Step 1: Write failing tests** for chunk splitting, source metadata preservation, empty document handling, and retrieving chunks with citations.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Add a pgvector-compatible PostgreSQL service/build** and enable the `vector` extension through a Django migration. Keep the existing PostgreSQL 15 data volume safe.
- [ ] **Step 4: Implement assistant-owned source/chunk models, ingestion command, embedding-provider interface, and retrieval interface.**
- [ ] **Step 5: Configure embedding provider selection through backend environment variables** and return a clear configuration error when absent.
- [ ] **Step 6: Run retrieval tests and migrations** against a disposable/local database and confirm citations round-trip with each retrieved chunk.

### Task 4: Watchlists and supported instrument catalog

**Files:**
- Create: `rag-agent/frontend/src/watchlists/WatchlistStore.ts`
- Create: `rag-agent/backend/assistant/instruments/catalog.py`
- Create: `rag-agent/backend/assistant/tests/test_instruments.py`
- Create: `rag-agent/frontend/src/watchlists/WatchlistStore.test.ts`

**Interfaces:**
- `normalize_symbol(value: str) -> Instrument | None` resolves only configured symbols and aliases.
- Initial catalog contains symbol and display name from the stocks screen, not prices, holdings, platform IDs, or market-cap claims.
- User watchlists are stored in extension local storage for the first milestone and are not synced to FreeFinance.

- [ ] **Step 1: Write failing tests** for symbol normalization, unknown symbols, duplicate watchlist entries, add/remove, and local persistence.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Add the configured starter symbol list** using symbol/name pairs verified from the stocks screen.
- [ ] **Step 4: Implement extension-local watchlist CRUD** and the server-side symbol resolver; reject unknown/ambiguous symbols unless the user clarifies.
- [ ] **Step 5: Run the focused tests** and confirm there are no imports from FreeFinance watchlist models.

### Task 5: Independent web search and page-reading adapters

**Files:**
- Create: `rag-agent/backend/assistant/tools/search.py`
- Create: `rag-agent/backend/assistant/tools/page_reader.py`
- Create: `rag-agent/backend/assistant/tools/providers/__init__.py`
- Create: `rag-agent/backend/assistant/tools/providers/configured_search.py`
- Create: `rag-agent/backend/assistant/tests/test_search.py`
- Create: `rag-agent/backend/assistant/tests/test_page_reader.py`
- Modify: `rag-agent/frontend/src/content/pageLauncher.ts`

**Interfaces:**
- `SearchProvider.search(query: str, recency_days: int | None, limit: int) -> list[SearchResult]`.
- `PageReader.fetch(url: str) -> PageEvidence` returns title, publisher/domain, extracted text, published date when available, and fetched time.
- Search results are leads; only fetched page evidence can support cited material claims.
- Web provider choice and credentials are configuration; keys remain server-side.

- [ ] **Step 1: Write failing adapter tests** for ranking metadata, timeout, missing credentials, empty results, denied URL schemes/hosts, and page extraction failure.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Implement the provider-neutral adapter contract and bounded page reader** with URL/SSRF restrictions, timeouts, page/result limits, and source metadata.
- [ ] **Step 4: Add explicit page-analysis message handling** so selected visible text or a bounded main-content excerpt is sent only after user invocation; omit form values and hidden fields.
- [ ] **Step 5: Integrate a concrete search provider only after its account/API access is selected;** missing configuration must produce an actionable limitation, not a fabricated answer.
- [ ] **Step 6: Run adapter tests** with a local fake provider and confirm external pages are not fetched by Quick mode.

### Task 6: Deterministic calculations and sourced answers

**Files:**
- Create: `rag-agent/backend/assistant/tools/calculations.py`
- Create: `rag-agent/backend/assistant/orchestration/answer.py`
- Create: `rag-agent/backend/assistant/tests/test_calculations.py`
- Create: `rag-agent/backend/assistant/tests/test_answer_provenance.py`

**Interfaces:**
- `calculate_pe(price: Decimal, eps: Decimal, eps_basis: str) -> CalculationResult` rejects missing/non-positive EPS and preserves source/date metadata.
- `calculate_price_change(start: Decimal, end: Decimal) -> CalculationResult` rejects zero/missing start values.
- `AnswerComposer.compose(question, evidence, calculations) -> AssistantResponse` separates sourced claims, calculations, and limitations.

- [ ] **Step 1: Write failing tests** for valid results, zero/negative/missing inputs, mismatched periods, unit handling, and citation/input provenance.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Implement decimal-based calculations** and a response schema that cites the sources of every dynamic value.
- [ ] **Step 4: Run the calculation/provenance tests** and verify no arithmetic is delegated to free-form model output.

### Task 7: Bounded research orchestration and background jobs

**Files:**
- Create: `rag-agent/backend/assistant/orchestration/research.py`
- Create: `rag-agent/backend/assistant/tasks.py`
- Modify: `docker-compose.yml`
- Create: `rag-agent/backend/assistant/tests/test_research_flow.py`

**Interfaces:**
- `run_research(query, symbols, page_context=None) -> AssistantResponse` coordinates catalog resolution, knowledge retrieval, web search, page evidence, calculations, and answer composition.
- Enforce configured maximum search calls, pages, elapsed time, and response token budget.
- Research jobs return explicit states and limitations; no account/trading tools are registered.

- [ ] **Step 1: Write failing orchestration tests** for supported/unsupported ticker, Research versus Quick tool routing, provider errors, conflicting sources, and tool-call limits.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Implement the bounded research state flow** using injected providers so tests do not need live credentials.
- [ ] **Step 4: Add a Celery worker service using existing Redis configuration** for long research calls; preserve the synchronous response path for quick answers.
- [ ] **Step 5: Run the flow tests** and verify the Quick path cannot call search or market-data tools.

### Task 8: Extension/API integration and Docker verification

**Files:**
- Modify: `rag-agent/frontend/src/sidepanel/SidePanel.tsx`
- Create: `rag-agent/frontend/src/sidepanel/api.ts`
- Modify: `docker-compose.yml`
- Modify: `README.md`
- Create: `rag-agent/frontend/README.md`

**Interfaces:**
- The extension sends `mode`, query, selected symbols, and user-consented page context to the assistant endpoint.
- Research responses show progress, source links, dates, calculation details, and limitations. Quick responses show cached-source age where relevant.
- Provider secrets and raw backend exception details are never exposed to the extension.

- [ ] **Step 1: Write failing integration tests** for successful Quick/Research display, provider-unavailable errors, citations, and page-context consent.
- [ ] **Step 2: Run the tests and confirm expected failures.**
- [ ] **Step 3: Connect the extension to the Django API** using configurable API base URL and safe timeout/error handling.
- [ ] **Step 4: Document local extension loading, API configuration, independent data boundaries, and provider setup.**
- [ ] **Step 5: Build the extension and backend containers; run requested Django checks, migration checks, and focused tests.**
- [ ] **Step 6: Manually load the unpacked extension in Chrome, open the side panel on a normal webpage, run Quick mode, and test Research mode with a configured provider.**

## Decisions required before provider integration

1. LLM and embedding provider, and whether its API credentials are available.
2. Web-search provider and whether its API credentials are available.
3. Independent market-data source, or whether the first release should calculate only from values found in sourced public pages.
4. Whether extension watchlists should remain on one browser profile for the MVP or sync through assistant-owned backend tables.
5. Whether to keep the current unsupported runtime for local prototyping, or upgrade to a supported Django/Python pair before starting the public extension API.
