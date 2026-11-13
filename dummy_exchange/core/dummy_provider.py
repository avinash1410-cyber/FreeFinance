from datetime import datetime, timezone, timedelta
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

    @staticmethod
    def get_ist_now() -> datetime:
        return datetime.now(timezone(timedelta(hours=5, minutes=30)))

    def is_market_open(self) -> bool:
        ist = self.get_ist_now()
        if ist.weekday() >= 5:
            return False
        market_open = ist.replace(hour=9, minute=15, second=0, microsecond=0)
        market_close = ist.replace(hour=15, minute=30, second=0, microsecond=0)
        return market_open <= ist <= market_close

    def get_market_status(self) -> MarketStatus:
        ist = self.get_ist_now()
        is_open = self.is_market_open()
        if is_open:
            session = TradingSession.REGULAR_OPEN
            msg = "Exchange is OPEN for continuous automated matching."
        else:
            session = TradingSession.CLOSED
            msg = "Market Closed (Official NSE Close at 03:30 PM IST). Reopens 09:15 AM IST."

        return MarketStatus(
            exchange=self.exchange_code,
            session=session,
            trading_day=ist.strftime("%Y-%m-%d"),
            server_time=ist.isoformat(),
            is_open=is_open,
            message=msg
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
