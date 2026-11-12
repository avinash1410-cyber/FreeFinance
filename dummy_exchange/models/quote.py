from pydantic import BaseModel, Field
from typing import List, Optional


class MarketQuote(BaseModel):
    symbol: str
    exchange: str = "NSE"
    last_price: float = Field(..., description="Last Traded Price (LTP)")
    change: float = Field(..., description="Absolute change from previous close")
    p_change: float = Field(..., description="Percentage change from previous close")
    open: float = Field(..., description="Opening price of the session")
    high: float = Field(..., description="Day's high price")
    low: float = Field(..., description="Day's low price")
    close: float = Field(..., description="Previous session closing price")
    volume: int = Field(..., description="Total cumulative traded volume (shares)")
    turnover: float = Field(..., description="Total traded value (INR / USD)")
    vwap: float = Field(..., description="Volume Weighted Average Price")
    last_traded_quantity: int = 25
    last_trade_time: str
    upper_circuit: float
    lower_circuit: float
    yearly_high: float
    yearly_low: float
    timestamp: str


class BatchQuotesResponse(BaseModel):
    exchange: str = "NSE"
    server_time: str
    total_count: int
    quotes: List[MarketQuote]


class Candle(BaseModel):
    timestamp: str = Field(..., description="Candle start timestamp (ISO 8601)")
    open: float
    high: float
    low: float
    close: float
    volume: int
