from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class OrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"


class OrderStatus(str, Enum):
    FILLED = "FILLED"
    PARTIALLY_FILLED = "PARTIALLY_FILLED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class OrderExecutionRequest(BaseModel):
    client_id: str = Field(..., description="Unique user or broker account identifier")
    client_order_id: str = Field(..., description="Client side reference ID")
    symbol: str
    exchange: str = "NSE"
    side: OrderSide
    order_type: OrderType = OrderType.MARKET
    quantity: int = Field(..., gt=0)
    price: Optional[float] = Field(None, description="Required for LIMIT orders")
    disclosed_quantity: Optional[int] = 0


class OrderExecutionResponse(BaseModel):
    exchange_order_id: str
    client_order_id: str
    trade_id: Optional[str] = None
    symbol: str
    exchange: str = "NSE"
    side: OrderSide
    status: OrderStatus
    ordered_quantity: int
    filled_quantity: int
    execution_price: float
    rejection_reason: Optional[str] = None
    execution_timestamp: str
