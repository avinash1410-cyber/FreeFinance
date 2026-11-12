from datetime import datetime, timezone
from typing import List, Optional
from core.base_provider import BaseExchangeProvider
from core.market_simulator import MarketSimulator
from core.matching_engine import MatchingEngine
from models.instrument import SecurityMaster, MarketStatus, TradingSession
from models.quote import MarketQuote, Candle
from models.order_book import OrderBookDepth
from models.order import OrderExecutionRequest, OrderExecutionResponse


class DummyExchangeProvider(BaseExchangeProvider):
    """
    Simulated implementation of BaseExchangeProvider.
    Maintains in-memory order books, continuous random walk ticks,
    and simulated matching engine.
    """

    def __init__(self, exchange_code: str = "NSE"):
        self.exchange_code = exchange_code
        self.simulator = MarketSimulator()
        self.matching_engine = MatchingEngine(self.simulator)

    def get_market_status(self) -> MarketStatus:
        now = datetime.now(timezone.utc)
        return MarketStatus(
            exchange=self.exchange_code,
            session=TradingSession.REGULAR_OPEN,
            trading_day=now.strftime("%Y-%m-%d"),
            server_time=now.isoformat(),
            is_open=True,
            message="Exchange is OPEN for continuous automated matching."
        )

    def list_instruments(self) -> List[SecurityMaster]:
        return self.simulator.list_all_securities()

    def get_instrument(self, symbol: str) -> Optional[SecurityMaster]:
        return self.simulator.get_security_master(symbol)

    def get_quote(self, symbol: str) -> Optional[MarketQuote]:
        return self.simulator.get_quote(symbol)

    def get_all_quotes(self) -> List[MarketQuote]:
        return self.simulator.get_all_quotes()

    def get_depth(self, symbol: str) -> Optional[OrderBookDepth]:
        return self.simulator.get_order_book(symbol)

    def get_candles(self, symbol: str, interval: str = "5m", count: int = 60) -> List[Candle]:
        return self.simulator.get_candles(symbol=symbol, interval=interval, count=count)

    def execute_order(self, request: OrderExecutionRequest) -> OrderExecutionResponse:
        return self.matching_engine.process_order(request)
