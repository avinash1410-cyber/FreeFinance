from abc import ABC, abstractmethod
from typing import List, Dict, Optional
from models.instrument import SecurityMaster, MarketStatus
from models.quote import MarketQuote, Candle
from models.order_book import OrderBookDepth
from models.order import OrderExecutionRequest, OrderExecutionResponse


class BaseExchangeProvider(ABC):
    """
    Abstract Exchange Provider Interface.
    Allows seamlessly swapping the Dummy Exchange with a real
    exchange connection (NSE, BSE, FIX Protocol, Interactive Brokers, KiteConnect, etc.)
    """

    @abstractmethod
    def get_market_status(self) -> MarketStatus:
        """Returns current exchange trading session and health status."""
        pass

    @abstractmethod
    def list_instruments(self) -> List[SecurityMaster]:
        """Returns list of all active tradeable securities on the exchange."""
        pass

    @abstractmethod
    def get_instrument(self, symbol: str) -> Optional[SecurityMaster]:
        """Returns security master specifications for a given symbol."""
        pass

    @abstractmethod
    def get_quote(self, symbol: str) -> Optional[MarketQuote]:
        """Returns real-time L1 quote (LTP, OHLC, Volume, VWAP, Circuits)."""
        pass

    @abstractmethod
    def get_all_quotes(self) -> List[MarketQuote]:
        """Returns snapshot quotes for all listed symbols."""
        pass

    @abstractmethod
    def get_depth(self, symbol: str) -> Optional[OrderBookDepth]:
        """Returns real-time L2 order book (5 Best Bids & Asks)."""
        pass

    @abstractmethod
    def get_candles(self, symbol: str, interval: str = "5m", count: int = 60) -> List[Candle]:
        """Returns historical / intraday OHLCV candlestick series."""
        pass

    @abstractmethod
    def execute_order(self, request: OrderExecutionRequest) -> OrderExecutionResponse:
        """Simulates or routes order execution to the exchange matching engine."""
        pass
