from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List, Optional
from datetime import datetime, timezone
from models.instrument import SecurityMaster, MarketStatus
from models.quote import MarketQuote, BatchQuotesResponse, Candle
from models.order_book import OrderBookDepth
from core.base_provider import BaseExchangeProvider

router = APIRouter(prefix="/api/v1", tags=["Exchange Market Data"])


def get_provider() -> BaseExchangeProvider:
    import main
    return main.exchange_provider


@router.get("/exchange/status", response_model=MarketStatus)
def get_exchange_status(provider: BaseExchangeProvider = Depends(get_provider)):
    """Returns trading session, exchange status, and server time."""
    return provider.get_market_status()


@router.get("/instruments", response_model=List[SecurityMaster])
def list_instruments(provider: BaseExchangeProvider = Depends(get_provider)):
    """Returns security master list for all listed instruments on the exchange."""
    return provider.list_instruments()


@router.get("/instruments/{symbol}", response_model=SecurityMaster)
def get_instrument_details(symbol: str, provider: BaseExchangeProvider = Depends(get_provider)):
    """Returns specific security master details (ISIN, lot size, circuit limits)."""
    inst = provider.get_instrument(symbol)
    if not inst:
        raise HTTPException(status_code=404, detail=f"Instrument '{symbol}' not found on exchange.")
    return inst


@router.get("/market/quote/{symbol}", response_model=MarketQuote)
def get_quote(symbol: str, provider: BaseExchangeProvider = Depends(get_provider)):
    """Returns Level 1 real-time quote (LTP, Day High/Low, Volume, VWAP, Circuit Bands)."""
    quote = provider.get_quote(symbol)
    if not quote:
        raise HTTPException(status_code=404, detail=f"No active quote for symbol '{symbol}'.")
    return quote


@router.get("/market/quotes", response_model=BatchQuotesResponse)
def get_batch_quotes(
    symbols: Optional[str] = Query(None, description="Comma-separated symbols, e.g. RELIANCE,TCS,AAPL"),
    provider: BaseExchangeProvider = Depends(get_provider)
):
    """Returns batch snapshot quotes for multiple or all listed securities."""
    all_quotes = provider.get_all_quotes()
    if symbols:
        sym_list = [s.strip().upper() for s in symbols.split(",") if s.strip()]
        all_quotes = [q for q in all_quotes if q.symbol in sym_list]

    return BatchQuotesResponse(
        exchange=provider.get_market_status().exchange,
        server_time=datetime.now(timezone.utc).isoformat(),
        total_count=len(all_quotes),
        quotes=all_quotes
    )


@router.get("/market/depth/{symbol}", response_model=OrderBookDepth)
def get_market_depth(symbol: str, provider: BaseExchangeProvider = Depends(get_provider)):
    """Returns Level 2 order book depth (5 Best Bids & Asks, Total Quantities, Spread)."""
    depth = provider.get_depth(symbol)
    if not depth:
        raise HTTPException(status_code=404, detail=f"No order book depth available for '{symbol}'.")
    return depth


@router.get("/market/candles/{symbol}", response_model=List[Candle])
def get_candles(
    symbol: str,
    interval: str = Query("5m", regex="^(1m|5m|15m|1h|1d)$"),
    count: int = Query(60, ge=1, le=500),
    provider: BaseExchangeProvider = Depends(get_provider)
):
    """Returns historical/intraday OHLCV candlestick series for technical charts."""
    candles = provider.get_candles(symbol, interval=interval, count=count)
    if not candles:
        raise HTTPException(status_code=404, detail=f"Candle data unavailable for '{symbol}'.")
    return candles
