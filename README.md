# FreeFinance — Next-Gen Social Trading, Delegated Portfolio & Live Exchange Platform

> For a source-checked explanation of the current implementation, request flows, local setup, and deployment gaps, see the [architecture and project guide](architecture/README.md) and its [editable Excalidraw diagrams](architecture/excalidraw/).

FreeFinance is a full-stack, enterprise-grade financial trading platform designed for modern retail investors and quantitative traders. It bridges social trading, delegated portfolio management, real-time exchange simulation, AI-driven market intelligence (RAG), and in-memory Redis caching into a unified fintech ecosystem.

---

## 🏛️ System Architecture Overview

```mermaid
flowchart LR
    Browser[Browser] -->|loads app and same origin requests| Nginx[Frontend Nginx]
    Nginx -->|serves built assets| React[React 17 SPA]
    Nginx -->|/api/* and app routes| Django[Django REST API]
    Nginx -->|/api/v1/* and /ws/*| Exchange[FastAPI dummy exchange]
    Browser -->|JWT API calls| Nginx
    Browser -->|quotes and WebSocket ticks| Nginx
    Django -->|ORM| Postgres[(PostgreSQL)]
    Django <-->|cache| Redis[(Redis)]
    Django -->|ExchangeClient HTTP| Exchange
    Django --> RAG[Keyword retrieval and template response]
```

This is the implemented local architecture. Market data and fills come from an in-memory simulator; the assistant uses keyword retrieval and response templates, with no external LLM or vector database. The detailed [architecture and project guide](architecture/README.md) explains each flow and deployment.

---

## 📦 Microservices & Tech Stack

| Service Container | Image / Tech | Host Port | Role & Responsibilities |
| :--- | :--- | :--- | :--- |
| **`freefinance-frontend`** | React 18, Styled-Components, Nginx:Alpine | `3000:80` | High-frequency trading UI, canvas chart engine, dynamic intraday sliders, fullscreen trading terminal. |
| **`freefinance-backend`** | Django 4.0.1, DRF, Python 3.9 | `8000:8000` | REST API, authentication, trading desk logic, delegated order execution, RAG copilot service. |
| **`freefinance-redis`** | Redis 7 Alpine | `6379:6379` | In-memory cache for marketplace lists, trader profiles, client desk analytics, and cache invalidation. |
| **`freefinance-dummy-exchange`**| FastAPI, Uvicorn, Python 3.10+ | `8080:8080` | Real-time exchange simulation engine, stochastic price generator, Level-2 depth, WebSocket tick broadcast. |
| **`freefinance-db`** | PostgreSQL 15 Alpine | `5434:5432` | Relational persistent store for user accounts, customer balances, trader portfolios, order history. |

The separate browser document assistant is in [`rag-agent/`](./rag-agent/README.md). Its Django backend listens on port `8010`, and its Chrome extension is built from `rag-agent/frontend/`. It searches approved report pages and SEBI educational material, and does not use the FreeFinance database, accounts, watchlists, or dummy exchange. The platform's pre-existing `/rag/` copilot remains part of the FreeFinance backend.

---

## 🧩 Architectural Modules Breakdown

### 1. Interactive Canvas Financial Chart Suite (`StockMarketChart.jsx`)
- **HTML5 2D Canvas Engine**: Pure hardware-accelerated canvas chart avoiding heavy third-party bundle overhead.
- **5-Second Progressive Point Progression**:
  - Automatically loads baseline history once on mount/timeframe change.
  - Every 5 seconds (`PROGRESSION_INTERVAL_MS = 5000`), the previous point is **locked into permanent history**, and a new progressive point is appended with continuous timestamps (`HH:MM:SS`).
  - Active tip updates in real time with incoming ticks between 5-second interval locks.
- **Red/Green Baseline Threshold Dash Line**:
  - Horizontal reference dashed line (`[6, 5]`) drawn at the baseline price (`effectiveBaseline`).
  - Canvas linear gradient dynamically splits at the baseline: green gradient fill and stroke when price is above the dashed line, red gradient fill and stroke when price dips below.
  - Interactive "Baseline Dash Line" indicator toggle pill.
- **Fullscreen Terminal & Integrated RAG Sidebar**:
  - Clickable Fullscreen button expands the trading chart to 100vw/100vh with dark theme (`#0b1120`).
  - Embeds the AI Copilot on the left side with seamless contextual stock queries.

---

### 2. Live Market Streaming & Intraday Sliders (`ViewStock.jsx`, `LiveMarketContext.jsx`)
- **WebSocket Streaming Feed**: Connects to `ws://localhost:8080/ws/ticks` with automated fallback to HTTP polling every 1.5s.
- **Dynamic Intraday Range Sliders**:
  - **Today's Range**: Dynamically calculates position percentage:
    $$\text{todayPct} = \frac{\text{LTP} - \text{Low}}{\text{High} - \text{Low}} \times 100$$
    The slider pin and gradient fill dynamically glide across the bar (`transition: 0.35s ease`) with live `LTP: ₹...` readout.
  - **52-Week Range**: Continuously computes `52W Low`, live `LTP`, and `52W High` based on live streaming ticks.
  - **Intraday Levels & Circuits**: Dynamic display of Open Price, Previous Close, Upper Circuit (+10%), and Lower Circuit (-10%).

---

### 3. Redis In-Memory Caching Architecture
- **Configuration**: Uses Django 4's built-in `django.core.cache.backends.redis.RedisCache` connecting to `redis://redis:6379/1`.
- **Targeted Low-Frequency Views**:
  1. `freefinance:traders:marketplace` (`GET /trader/`, TTL 180s) — Verified Traders marketplace.
  2. `freefinance:trader:profile:<id>` (`GET /trader/profile/<id>/`, TTL 180s) — Trader profiles.
  3. `freefinance:trader:clients:<user_id>` (`GET /trader/clients/`, TTL 60s) — Earn desk clients.
  4. `freefinance:account:hires_list:<user_id>` (`GET /account/hires_list/`, TTL 60s) — Hired traders list.
  5. `freefinance:trader:client_detail:<trader_id>:<client_id>` (`GET /trader/client/<id>/`, TTL 60s) — Client portfolio detail.
- **Cache Invalidation Lifecycle**:
  - `hireTrader` / `removeTrader`: Invalidates marketplace, trader profiles, and relationship desks.
  - `TraderClientBuy` / `TraderClientSell`: Invalidates client detail performance stats and trader desks.
  - `invest`: Invalidates hired trader portfolios and allocated capital stats.
- **Diagnostics**:
  - HTTP header `X-Cache: HIT` or `X-Cache: MISS` attached to all cached responses.
  - Live inspection endpoint: `GET /account/redis_status/`.

---

### 4. Dummy Stock Exchange Simulator (`dummy_exchange/`)
- **Stochastic Price Process**: Implements Geometric Brownian Motion (GBM) with jump-diffusion:
  $$dS_t = \mu S_t dt + \sigma S_t dW_t + J_t dN_t$$
- **Persistent Candle History**: Retains full rolling OHLCV candle histories across standard intervals (`1m`, `5m`, `15m`, `1h`, `1d`) so charts maintain smooth continuity.
- **Level-2 Market Depth Engine**: Generates continuous bid/ask order book depth with volume-weighted tiers.
- **Tick Broadcaster**: High-frequency WebSocket broadcaster pushing live ticks (`symbol`, `ltp`, `change`, `p_change`, `open`, `high`, `low`, `close`, `vwap`, `circuit limits`, `52w extremes`).

---

### 5. RAG AI Market Copilot (`rag/`)
- **TF-IDF + Vector Retrieval**: Retrieves curated knowledge docs regarding stocks, delegation rules, fee structures, and trading strategies.
- **Live Context Injection**: Automatically injects live quote prices, trader statistics, and user portfolio balances into the prompt before generating responses.
- **Action Intent Recognition**: Auto-detects user intent (e.g., "Take me to Top Traders", "Show Microsoft Stock") and displays interactive deep-link pills inside the chat widget.

---

### 6. Relational Data Model (PostgreSQL)
- **`Customer`**: Extends Django `User` with wallet balance, phone, address, and trader flag.
- **`Trader`**: Professional portfolio managers with verified credentials and client assignments.
- **`RelationShip`**: Formal investor-trader contract tracking `invested` capital, `Turnout`, and delegated orders.
- **`Stock`**: Securities listed across Technology, Automotive, Banking, and Energy sectors.
- **`Order`**: Executed equity transactions with buy/sell flags, order price, quantity, and timestamp.
- **`Watchlist`**: User-curated collections of watched stock symbols.

---

## 🚀 Running the Full Stack (Docker Compose)

### Prerequisites
- Docker Engine 24.0+ & Docker Compose v2+

### 1. Clone & Start Services
```bash
git clone https://github.com/avinash1410-crypto/FreeFinance.git
cd FreeFinance

# Start all 5 microservices in detached mode
docker compose up -d
```

### 2. Verify Container Health
```bash
docker compose ps
```
All services should be in state `Up` / `Up (healthy)`:
- `freefinance-frontend` -> `http://localhost:3000`
- `freefinance-backend` -> `http://localhost:8000`
- `freefinance-dummy-exchange` -> `http://localhost:8080`
- `freefinance-redis` -> `localhost:6379`
- `freefinance-db` -> `localhost:5434`

### 3. Verify Redis Caching
```bash
# Check Redis connectivity & metrics
curl -s http://localhost:8000/account/redis_status/

# Verify cache HIT on second request
curl -s -i http://localhost:8000/trader/ | grep "X-Cache"
```

---

## 🔗 Port & Service Matrix

| Port | Service | Protocol | Key Endpoints |
| :--- | :--- | :--- | :--- |
| **`3000`** | Frontend Client | HTTP | `/`, `/stocks`, `/stock/:id`, `/traders`, `/trader/:id`, `/Earn` |
| **`8000`** | Django Backend | HTTP | `/account/`, `/trader/`, `/stock/`, `/relationship/`, `/rag/` |
| **`8080`** | Dummy Exchange | HTTP / WS | `/api/v1/market/quotes`, `/candles`, `/depth`, `/ws/ticks` |
| **`6379`** | Redis Cache | RESP | Redis DB 1 |
| **`5434`** | PostgreSQL DB | TCP | Internal port 5432 |

---

## 👨‍💻 Default Demo Credentials
- **Username**: `alex_quant`
- **Password**: `password123`
- Pre-seeded with ₹150,000 balance and 3 delegated investor clients.
