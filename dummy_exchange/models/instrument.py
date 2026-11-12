from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class MarketSegment(str, Enum):
    EQUITY = "EQUITY"
    INDEX = "INDEX"
    FNO = "FNO"
    COMMODITY = "COMMODITY"


class TradingSession(str, Enum):
    PRE_OPEN = "PRE_OPEN"
    REGULAR_OPEN = "REGULAR_OPEN"
    POST_CLOSE = "POST_CLOSE"
    HALTED = "HALTED"
    CLOSED = "CLOSED"


class MarketStatus(BaseModel):
    exchange: str = "NSE"
    session: TradingSession = TradingSession.REGULAR_OPEN
    trading_day: str
    server_time: str
    is_open: bool = True
    message: str = "Market is open for continuous trading."


class SecurityMaster(BaseModel):
    symbol: str = Field(..., description="Unique trading ticker (e.g. RELIANCE, AAPL)")
    company_name: str
    series: str = "EQ"
    isin: str = Field(..., description="International Securities Identification Number")
    segment: MarketSegment = MarketSegment.EQUITY
    exchange: str = "NSE"
    base_price: float = Field(..., description="Previous session closing price")
    tick_size: float = 0.05
    lot_size: int = 1
    face_value: float = 10.0
    upper_circuit_pct: float = 10.0
    lower_circuit_pct: float = 10.0
    upper_circuit_limit: float
    lower_circuit_limit: float
    yearly_high: float
    yearly_low: float
