# FreeFinance: project and architecture guide

This guide explains how the code in this repository works today. It is based on the Django, React, exchange simulator, Docker Compose, and Kubernetes files. Where older project documentation describes planned or aspirational behavior, this guide calls out the difference.

## Start here

FreeFinance is a browser based stock market and social trading demo. It combines:

- A React single page application for browsing stocks, portfolios, watchlists, traders, and live market screens.
- A Django REST API for accounts, portfolios, trader relationships, orders, and application data.
- A FastAPI service that simulates quotes, candles, market depth, and order execution.
- PostgreSQL for persistent application records and Redis for Django caching.

The exchange is simulated. It does not connect to a real broker or exchange. The AI copilot is implemented with keyword matching and response templates; it does not call a language model.

## Architecture diagrams

Open these editable files in Excalidraw:

- [Overall system](./excalidraw/01-overall-system.excalidraw)
- [RAG assistant](./excalidraw/02-rag-assistant.excalidraw)
- [Market data and trading](./excalidraw/03-market-and-orders.excalidraw)
- [Kubernetes deployment](./excalidraw/04-kubernetes-deployment.excalidraw)

## How a browser request moves through the system

The diagram below shows the actual request paths: Nginx serves the React bundle and routes calls to Django or the simulated exchange. Django also calls the exchange directly for snapshots and orders.

```mermaid
flowchart LR
    Browser[Browser] -->|loads app and makes same origin calls| Nginx[Frontend Nginx]
    Nginx -->|serves static bundle| React[React SPA]
    Nginx -->|/api/v1/* and /ws/*| Exchange[FastAPI dummy exchange]
    Nginx -->|/api/* and app routes| Django[Django REST API]
    Django -->|ORM| Postgres[(PostgreSQL)]
    Django <-->|cache| Redis[(Redis)]
    Django -->|ExchangeClient HTTP| Exchange
    Redis -.->|configured broker; no worker in manifests| Celery[Celery tasks]
```

The frontend container serves the React build through Nginx. Nginx also routes API traffic to the correct service:

```text
Browser
  └─ HTTP ─> Frontend Nginx
                ├─ /api/v1/* ─> FastAPI dummy exchange
                ├─ /ws/*      ─> FastAPI WebSocket feed
                ├─ /api/*     ─> Django (JWT endpoints)
                └─ app routes ─> Django (account, stock, trader, RAG, etc.)
```

The React app uses same origin paths, so the browser does not need to know the internal Docker service names. Separately, Django's `ExchangeClient` calls `http://dummy-exchange:8080` by default for market data and order execution. `EXCHANGE_SERVICE_URL` can override that URL.

The main services and their roles are:

| Service | Implementation | Main responsibility | Local Compose port |
|---|---|---|---:|
| Frontend | React 17 build served by Nginx | User interface and same origin proxy | `3000` |
| Backend | Django 4.0.1, Django REST Framework, SimpleJWT | Accounts, stock catalog, portfolios, trader features, RAG endpoint | `8000` |
| Dummy exchange | FastAPI and Uvicorn | Synthetic quotes, candles, depth, WebSocket ticks, simulated fills | `8080` |
| PostgreSQL | PostgreSQL 15 | Persistent application data | `5434` on host, `5432` in Compose |
| Redis | Redis 7 | Django cache; configured as Celery broker | `6379` |

The version in `frontend/package.json` is React 17. The older root README says React 18, so this guide uses the package manifest as the source for that detail.

## Frontend

The app entry point is `frontend/src/App.jsx`. It registers pages for the home screen, stock list and detail, registration and login, watchlists, portfolios, trader profiles, trader clients, and indexes. `RAGAgentWidget` is mounted across the app.

Three contexts provide shared state:

- `AuthContext` stores JWT tokens in browser `localStorage`, decodes the access token, and exposes login/logout actions. Login requests a token pair from `/api/token/`; `useAxios` adds the bearer token and refreshes expired access tokens at `/api/token/refresh/`.
- `LiveMarketContext` opens a same origin WebSocket at `/ws/ticks`, reconnects after a disconnect, and also polls `/api/v1/market/quotes` every 1.5 seconds as a fallback.
- `ToastContext` provides shared notification state.

`frontend/nginx.conf` serves static files and sends `/api/v1/` and `/ws/` to the exchange. It sends `/api/` and Django application routes such as `/account/`, `/stock/`, `/trader/`, and `/rag/` to the backend.

## Backend applications

Django's URL configuration is in `backend/back/urls.py`. The installed apps split the application into these areas:

| Django app | What it contains |
|---|---|
| `account` | Customer profiles, registration, balance operations, stock buy/sell requests, trader hiring, watchlist helpers, Redis diagnostics |
| `stock` | Catalog records, stock search/detail, quote proxy, candles and depth endpoints |
| `trader` | Trader profiles, client views, and delegated buy/sell operations |
| `relationship` | Investor-to-trader relationship and investment records |
| `order` | User order/position records and read endpoints |
| `watchlist` | Watchlist records and endpoints |
| `category` | Stock categories |
| `design` | Legacy design/product endpoints and data |
| `paytm` | Payment initiation and callback endpoints |
| `rag` | Chat endpoint, retrieval, and response generation |

Most API routes are under a prefix. Examples include `/account/`, `/stock/`, `/trader/`, `/relationship/`, `/order/`, `/watchlist/`, and `/rag/`. JWT endpoints live under `/api/token/` and `/api/token/refresh/`.

### Main data records

- Django's built in `User` stores login identity. `Customer` extends it with phone, address, and a balance.
- `Trader` associates a customer with a trader flag and a set of client customers.
- `RelationShip` links an investor customer and trader and stores invested/turnout amounts and related orders.
- `Stock` stores the app's stock catalog, category, displayed base price, and optional image/market cap fields.
- `Order` stores a customer, stock, quantity, amount, order price, a sell flag, and a trader reference.
- `Watchlist` and `Categories` support stock organization. `Design` belongs to a separate legacy app.

The stock catalog and exchange simulator are separate data sources. Django stores stock metadata; live prices are fetched from the exchange and overlaid on catalog responses when the exchange is reachable.

## Market data and trading flow

### Market data

The browser receives the tick feed through the Nginx WebSocket proxy; Django also requests snapshots and submits orders directly to the exchange service.

```mermaid
flowchart LR
    UI[React market UI] -->|/api/v1/*| Nginx[Frontend Nginx]
    Nginx -->|REST proxy| Market[FastAPI market routes]
    Market --> Simulator[In memory market simulator]
    Simulator -->|tick batches| Feed[WebSocket feed]
    Feed -->|/ws/* proxy| Nginx
    Nginx -->|browser WebSocket| UI
    UI -->|account buy or sell request| Django[Django API]
    Django --> ExchangeClient[ExchangeClient]
    ExchangeClient -->|POST /api/v1/orders/execute| Match[Matching engine]
    Match --> Simulator
    Django -->|save order or position| DB[(PostgreSQL)]
```


The exchange simulator starts in `dummy_exchange/main.py`. On startup it creates one `DummyExchangeProvider` and runs a background task that updates the simulator and broadcasts quote batches on a configured interval, one second by default.

The FastAPI service exposes:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Health response |
| `GET` | `/api/v1/exchange/status` | Simulated market status |
| `GET` | `/api/v1/instruments` | Instrument list |
| `GET` | `/api/v1/instruments/{symbol}` | Instrument details |
| `GET` | `/api/v1/market/quote/{symbol}` | One quote |
| `GET` | `/api/v1/market/quotes` | Batch quotes; optional comma separated `symbols` query |
| `GET` | `/api/v1/market/depth/{symbol}` | Simulated five level bid/ask depth |
| `GET` | `/api/v1/market/candles/{symbol}` | OHLCV candles; interval is `1m`, `5m`, `15m`, `1h`, or `1d` |
| `POST` | `/api/v1/orders/execute` | Simulated order execution |
| `WebSocket` | `/ws/ticks` | Broadcast quote ticks |

The simulator holds its live security state in process memory. The provider interface in `core/base_provider.py` provides a seam for a different provider, but no real provider is included.

### Buy and sell requests

The regular account flow is:

1. The authenticated React client sends a request to Django, such as `POST /account/buy_stock/` or `POST /account/sell_stock/`.
2. Django checks the customer, trader, and stock records, then calls `ExchangeClient`.
3. `ExchangeClient` sends the order to the exchange's `/api/v1/orders/execute` endpoint.
4. The exchange matching engine checks the symbol and, for limit orders, the circuit bands. It returns a simulated fill or rejection and updates the in-memory exchange state.
5. Django creates or updates an `Order` record and returns a response to the browser.

A nonzero `order_price` selects a limit order; a zero price selects a market order. Delegated trader routes are under `/trader/client/{id}/buy/`, `/sell/`, and `/order/`.

The Django `Order` record is not a complete exchange execution ledger: the exchange's generated trade and exchange order identifiers are not stored in that model. Also, the buy/sell views calculate the order amount from the submitted price. For a market order with a zero submitted price, that amount can be zero even when the exchange returns a fill price. Treat order history and P&L figures accordingly.

## RAG assistant

The React widget sends `POST /rag/chat/` with a `query`. It includes the current bearer token when the user is signed in. The endpoint accepts anonymous requests, and authenticated requests can include user-specific portfolio context.

The flow below shows the implemented retrieval and response path. Retrieval combines static keyword entries with Django data and, when needed, exchange quotes; a rule based generator creates the response.

```mermaid
flowchart LR
    Widget[React chat widget] -->|POST /rag/chat/| Endpoint[Django RAG endpoint]
    Endpoint --> Retriever[Keyword based retriever]
    Retriever --> KB[Static knowledge entries]
    Retriever --> Models[(Django models)]
    Retriever -->|quote lookup| Exchange[Dummy exchange]
    KB --> Retriever
    Models --> Retriever
    Exchange --> Retriever
    Retriever -->|context and source labels| Generator[Rule based response generator]
    Generator -->|answer, labels, prompts| Endpoint
    Endpoint --> Widget
```

The service works in three steps:

1. `knowledge_base.py` contains a small set of static text entries with keyword lists.
2. `retriever.py` selects entries by substring/keyword matching and queries Django stock, trader, order, and customer records. It can also fetch batch quotes from the exchange.
3. `generator.py` chooses a response template based on query words. It returns response text, source labels, and suggested prompts.

This implementation does not use TF-IDF, vector embeddings, a vector database, or an external LLM. Some response templates contain estimates or fixed market commentary; do not treat them as verified investment analysis. The source labels are labels returned by the code, not formal citations.

## Cache and persistence

Django is configured to use PostgreSQL when database environment variables are present; otherwise settings fall back to a local SQLite file. The Compose deployment sets PostgreSQL variables. Django's cache backend is Redis at `redis://redis:6379/1`, with the `freefinance` key prefix. The helper functions in `back/cache_utils.py` catch Redis errors so cache failures generally fall back to database work.

The trader views use short cache lifetimes (60 or 180 seconds) for selected profile and client responses. Account and trader actions remove related cached entries after changes. Redis is also named as the Celery broker in Django settings, but the inspected Compose and Kubernetes manifests do not start a Celery worker.

In Compose, PostgreSQL and Redis use named volumes. The Kubernetes manifests persist PostgreSQL through a PVC but do not mount persistent storage for Redis. Exchange state is in memory in both deployment modes.

## Run locally with Docker Compose

### Requirements

- Docker Engine
- Docker Compose v2

From the repository root:

```bash
docker compose up --build
```

The Compose file builds the frontend, backend, and exchange images and starts PostgreSQL and Redis. The backend startup command runs database migrations, calls the seed script, and starts Django's development server. Open the UI at `http://localhost:3000`.

Useful local endpoints:

- Frontend: `http://localhost:3000`
- Django API: `http://localhost:8000`
- Exchange API: `http://localhost:8080`
- PostgreSQL host port: `localhost:5434`
- Redis: `localhost:6379`

Stop the stack with `Ctrl+C` when running in the foreground, or use `docker compose down` from another terminal. Named database/cache volumes remain unless explicitly removed.

The Compose configuration is for development: it sets Django debug mode on, uses development credentials, and runs Django's development server rather than Gunicorn. Do not expose it as a production deployment.

## Kubernetes manifests

The frontend is the only externally exposed service; the backend and its dependencies are cluster services. This diagram summarizes the relationships declared by the manifests.

```mermaid
flowchart LR
    Client[Browser] -->|NodePort :30080| Frontend[Frontend deployment]
    Frontend -->|proxy routes| Backend[Backend deployment]
    Backend --> Postgres[(PostgreSQL pod + PVC)]
    Backend --> Redis[(Redis pod; no PVC)]
    Backend --> Exchange[Dummy exchange deployment]
    Migration[Migration Job] --> Postgres
```


The `k8s/` folder contains:

- `infrastructure.yaml`: namespace, database Secret, PostgreSQL Deployment/Service/PVC, and Redis Deployment/Service.
- `backend-migration.yaml`: one-shot Django migration Job.
- `backend.yaml`: backend Deployment and ClusterIP Service; runs Gunicorn with three workers.
- `dummy-exchange.yaml`: exchange Deployment and ClusterIP Service with health probes.
- `frontend.yaml`: frontend Deployment and NodePort Service on `30080`.

These manifests describe a small single-replica setup. Before applying them, address the following items:

1. `backend.yaml` and `backend-migration.yaml` refer to `freefinance-app-secret` for `DJANGO_SECRET_KEY`, but `infrastructure.yaml` does not create that Secret. Create it securely in the cluster before starting the backend and migration job.
2. The app images must be built and made available to the Kubernetes cluster under the names used by the manifests (`freefinance-backend:latest`, `freefinance-frontend:latest`, and `freefinance-dummy-exchange:latest`).
3. Run the migration Job before relying on the backend. The seed command used by Compose is not included in the Kubernetes migration Job.
4. The sample database Secret contains development settings and must be replaced for any shared or production environment.

The manifests do not define an Ingress, TLS termination, autoscaling, a Celery worker, or Redis persistence. Readiness/liveness checks exist, but those alone do not make the deployment production ready.

## Configuration map

| Setting | Used by | Purpose |
|---|---|---|
| `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | Django | Select database engine and connection |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG` | Django | Signing key and debug mode |
| `REDIS_URL` | Django | Cache connection; default is Redis DB 1 |
| `CELERY_BROKER_URL` | Django | Configured broker URL; no worker is defined in the included deployment files |
| `EXCHANGE_SERVICE_URL` | Django | Backend-to-exchange base URL; defaults to `http://dummy-exchange:8080` |
| `EXCHANGE_CODE`, `TICK_INTERVAL_SEC`, `HOST`, `PORT` | Exchange | Simulated exchange identity, tick interval, and listener settings |

## Important implementation gaps

Use this list to separate working structure from product claims in older docs:

- **Simulated trading only:** quotes and fills are generated by the local exchange simulator; no live market/broker integration exists.
- **Template-based assistant:** the RAG folder retrieves by keywords and generates fixed responses; it is not an LLM-backed financial assistant.
- **In-memory market state:** exchange state disappears when the exchange process restarts and is not shared between replicas.
- **Order accounting:** market order amounts can be recorded as zero, and exchange fill IDs are not persisted in Django's `Order` model.
- **Kubernetes secret reference:** the app secret consumed by the backend is absent from the provided infrastructure manifest.
- **Background processing:** Celery is listed/configured, but no worker service or task module was found in the inspected deployment/source paths.
- **Documentation drift:** the root README describes some capabilities and versions that differ from the source, including React 18 and vector/TF-IDF retrieval. This guide follows the checked package manifest and implementation.
- **Test coverage:** the inspected Django test modules are mostly placeholders; the RAG app has one basic service test. This guide was written from source inspection and does not claim that the project was executed or tested.

## Source files to read next

- Backend routing and configuration: `backend/back/urls.py`, `backend/back/settings.py`
- Trading and exchange integration: `backend/account/views.py`, `backend/stock/exchange_client.py`, `backend/stock/views.py`, `dummy_exchange/core/matching_engine.py`
- Assistant flow: `backend/rag/views.py`, `backend/rag/service.py`, `backend/rag/retriever.py`, `backend/rag/generator.py`
- Frontend routing and shared state: `frontend/src/App.jsx`, `frontend/src/context/AuthContext.js`, `frontend/src/context/LiveMarketContext.jsx`
- Local and cluster deployments: `docker-compose.yml`, `frontend/nginx.conf`, `k8s/`

For the project's original overview and demo seed notes, see the [root README](../README.md). This guide is the source-checked explanation of the current architecture and its limitations.
