import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import EXCHANGE_CODE, TICK_INTERVAL_SEC, EXCHANGE_PROVIDER_MODE
from core.dummy_provider import DummyExchangeProvider
from core.real_nse_provider import RealNSEProvider
from api.routes_market import router as market_router
from api.routes_orders import router as order_router
from api.websocket_feed import router as ws_router, manager as ws_manager

# Dynamic Exchange Provider: Real NSE Feed or Simulated Local Engine
if EXCHANGE_PROVIDER_MODE == "REAL_NSE":
    exchange_provider = RealNSEProvider(exchange_code=EXCHANGE_CODE)
else:
    exchange_provider = DummyExchangeProvider(exchange_code=EXCHANGE_CODE)


async def background_tick_broadcaster():
    """Continuously updates market ticks and broadcasts to WebSocket subscribers."""
    while True:
        try:
            status = exchange_provider.get_market_status()
            is_open = getattr(status, 'is_open', True)

            # STRICT NSE HOURS: Only simulate continuous micro-ticks if market is OPEN
            if is_open:
                if hasattr(exchange_provider, 'tick_all'):
                    exchange_provider.tick_all()
                elif hasattr(exchange_provider, 'simulator'):
                    exchange_provider.simulator.tick_all()

            quotes = exchange_provider.get_all_quotes()
            # Broadcast top quote tick summary
            payload = {
                "type": "TICK_BROADCAST",
                "exchange": EXCHANGE_CODE,
                "is_open": is_open,
                "session": getattr(status, 'session', 'REGULAR_OPEN'),
                "message": getattr(status, 'message', ''),
                "ticks": [
                    {
                        "symbol": q.symbol,
                        "ltp": q.last_price,
                        "change": q.change,
                        "p_change": q.p_change,
                        "volume": q.volume,
                        "open": q.open,
                        "high": q.high,
                        "low": q.low,
                        "close": q.close,
                        "vwap": q.vwap,
                        "upper_circuit": q.upper_circuit,
                        "lower_circuit": q.lower_circuit,
                        "yearly_high": q.yearly_high,
                        "yearly_low": q.yearly_low,
                        "timestamp": q.timestamp,
                    }
                    for q in quotes
                ]
            }
            await ws_manager.broadcast(payload)
        except Exception as e:
            print(f"[Broadcaster Error]: {e}")
        await asyncio.sleep(TICK_INTERVAL_SEC if is_open else 3.0)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Start background tick broadcaster
    task = asyncio.create_task(background_tick_broadcaster())
    yield
    task.cancel()


app = FastAPI(
    title=f"FreeFinance {EXCHANGE_CODE} Exchange Service",
    description=(
        "Simulated Exchange & Market Data Feed adhering to real-world exchange architectures "
        "(NSE / BSE / NASDAQ). Supports L1 Ticker, L2 5-depth Market Depth, OHLCV Candlesticks, "
        "and simulated Order Execution."
    ),
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(market_router)
app.include_router(order_router)
app.include_router(ws_router)


@app.get("/health")
def health_check():
    return {
        "status": "UP",
        "service": "Exchange Service",
        "exchange": EXCHANGE_CODE,
        "mode": EXCHANGE_PROVIDER_MODE,
        "provider": exchange_provider.__class__.__name__
    }


if __name__ == "__main__":
    import uvicorn
    from config import HOST, PORT
    uvicorn.run("main:app", host=HOST, port=PORT, reload=True)
