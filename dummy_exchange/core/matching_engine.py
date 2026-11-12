import uuid
from datetime import datetime, timezone
from models.order import (
    OrderExecutionRequest,
    OrderExecutionResponse,
    OrderStatus,
    OrderSide,
    OrderType,
)
from core.market_simulator import MarketSimulator


class MatchingEngine:
    def __init__(self, simulator: MarketSimulator):
        self.simulator = simulator

    def process_order(self, req: OrderExecutionRequest) -> OrderExecutionResponse:
        sec = self.simulator.securities.get(req.symbol.upper())
        now_iso = datetime.now(timezone.utc).isoformat()
        exch_order_id = f"EXCH-{uuid.uuid4().hex[:10].upper()}"

        if not sec:
            return OrderExecutionResponse(
                exchange_order_id=exch_order_id,
                client_order_id=req.client_order_id,
                symbol=req.symbol,
                exchange=req.exchange,
                side=req.side,
                status=OrderStatus.REJECTED,
                ordered_quantity=req.quantity,
                filled_quantity=0,
                execution_price=0.0,
                rejection_reason=f"Security '{req.symbol}' is not listed on {req.exchange}.",
                execution_timestamp=now_iso,
            )

        # Circuit Limit Validation
        if req.order_type == OrderType.LIMIT and req.price is not None:
            if req.price > sec.upper_circuit:
                return OrderExecutionResponse(
                    exchange_order_id=exch_order_id,
                    client_order_id=req.client_order_id,
                    symbol=req.symbol,
                    exchange=req.exchange,
                    side=req.side,
                    status=OrderStatus.REJECTED,
                    ordered_quantity=req.quantity,
                    filled_quantity=0,
                    execution_price=0.0,
                    rejection_reason=f"Limit price ₹{req.price} breaches upper circuit limit ₹{sec.upper_circuit}.",
                    execution_timestamp=now_iso,
                )
            if req.price < sec.lower_circuit:
                return OrderExecutionResponse(
                    exchange_order_id=exch_order_id,
                    client_order_id=req.client_order_id,
                    symbol=req.symbol,
                    exchange=req.exchange,
                    side=req.side,
                    status=OrderStatus.REJECTED,
                    ordered_quantity=req.quantity,
                    filled_quantity=0,
                    execution_price=0.0,
                    rejection_reason=f"Limit price ₹{req.price} breaches lower circuit limit ₹{sec.lower_circuit}.",
                    execution_timestamp=now_iso,
                )

        # Execution Price Calculation
        # For MARKET orders: execute at LTP or slightly inside spread
        if req.order_type == OrderType.MARKET:
            exec_price = sec.last_price
        else:
            exec_price = req.price if req.price else sec.last_price

        # Update volume and last traded price on the exchange
        sec.last_price = exec_price
        sec.volume += req.quantity
        sec.turnover += req.quantity * exec_price
        sec.last_trade_time = now_iso

        trade_id = f"TRD-{uuid.uuid4().hex[:12].upper()}"

        return OrderExecutionResponse(
            exchange_order_id=exch_order_id,
            client_order_id=req.client_order_id,
            trade_id=trade_id,
            symbol=sec.symbol,
            exchange=sec.exchange,
            side=req.side,
            status=OrderStatus.FILLED,
            ordered_quantity=req.quantity,
            filled_quantity=req.quantity,
            execution_price=exec_price,
            rejection_reason=None,
            execution_timestamp=now_iso,
        )
