from pydantic import BaseModel
from typing import List


class DepthLevel(BaseModel):
    price: float
    quantity: int
    orders: int


class OrderBookDepth(BaseModel):
    symbol: str
    exchange: str = "NSE"
    timestamp: str
    bids: List[DepthLevel]
    asks: List[DepthLevel]
    total_buy_quantity: int
    total_sell_quantity: int
    spread: float
    imbalance_ratio: float
