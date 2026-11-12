from fastapi import APIRouter, Depends
from models.order import OrderExecutionRequest, OrderExecutionResponse
from core.base_provider import BaseExchangeProvider

router = APIRouter(prefix="/api/v1/orders", tags=["Exchange Matching Engine"])


def get_provider() -> BaseExchangeProvider:
    import main
    return main.exchange_provider


@router.post("/execute", response_model=OrderExecutionResponse)
def execute_order(
    request: OrderExecutionRequest,
    provider: BaseExchangeProvider = Depends(get_provider)
):
    """
    Submits a trade order to the exchange matching engine.
    Performs circuit limit checks and validates order execution against current order book.
    """
    return provider.execute_order(request)
