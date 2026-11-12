# Dummy Exchange Service (Exchange Market Data & Order Matching Engine)

The **Dummy Exchange Service** is a standalone financial microservice designed to mirror real-world stock exchanges (**NSE / BSE / NASDAQ / NYSE**). It implements industry-standard market data protocols and an exchange matching engine architecture, enabling seamless integration now and effortless swapping with real broker or exchange feeds in the future.

---

## 🏛️ Exchange Architecture & Features

1. **Security Master (Instrument Directory)**
   - Tracks listing specifications: `symbol`, `series` (EQ), `ISIN`, `lot_size`, `tick_size`, `face_value`, and circuit bands ($\pm 10\%$).

2. **Level 1 Market Data (Ticker Feed)**
   - Real-time Last Traded Price (LTP), session Open/High/Low/Close, cumulative volume, total turnover, Volume Weighted Average Price (VWAP), and 52-week high/low limits.

3. **Level 2 Market Data (Market Depth / Order Book)**
   - Top 5 Best Bids and Asks with order counts, individual price-point quantities, bid-ask spread, and order imbalance ratios.

4. **Historical & Intraday Candlesticks (OHLCV)**
   - Candlestick resolution intervals: `1m`, `5m`, `15m`, `1h`, `1d`.

5. **Simulated Continuous Order Matching Engine**
   - Processes `MARKET` and `LIMIT` orders.
   - Enforces exchange circuit breaker limits (rejects orders attempting to trade above upper circuit or below lower circuit).
   - Generates unique Exchange Order IDs (`EXCH-...`) and Trade IDs (`TRD-...`).

6. **Real-time WebSocket Streaming (`/ws/ticks`)**
   - Continuous tick broadcast feed simulating an exchange multicast ticker plant.

---

## 🔌 Swapping with a Real Exchange in Future

The service uses an abstract provider interface: [`BaseExchangeProvider`](file:///home/whilter/Avinash_projects/FreeFinance/dummy_exchange/core/base_provider.py).

To connect to a real external exchange (e.g., **NSE NOW**, **Zerodha KiteConnect**, **Interactive Brokers**, **Alpha Vantage**, or **Polygon.io**):
1. Create a new class: `class RealExchangeProvider(BaseExchangeProvider)` in `dummy_exchange/core/real_provider.py`.
2. Implement the required interface methods (`get_quote`, `get_depth`, `get_candles`, `execute_order`).
3. In `main.py`, toggle `exchange_provider = RealExchangeProvider(...)`.

---

## 🚀 Key Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health status |
| `GET` | `/api/v1/exchange/status` | Current trading session, market calendar & server time |
| `GET` | `/api/v1/instruments` | Complete security master directory |
| `GET` | `/api/v1/instruments/{symbol}` | Individual instrument specifications |
| `GET` | `/api/v1/market/quote/{symbol}` | Level 1 quote (LTP, OHLC, Volume, VWAP) |
| `GET` | `/api/v1/market/quotes` | Batch snapshot quotes for all or selected symbols |
| `GET` | `/api/v1/market/depth/{symbol}` | Level 2 5-depth order book & bid-ask demand |
| `GET` | `/api/v1/market/candles/{symbol}` | OHLCV candles (`interval=1m,5m,15m,1h,1d`) |
| `POST` | `/api/v1/orders/execute` | Simulated order matching & execution |
| `WS` | `/ws/ticks` | Live WebSocket tick broadcast stream |
