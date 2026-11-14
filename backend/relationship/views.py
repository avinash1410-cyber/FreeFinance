from django.shortcuts import render
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status

from account.models import Customer
from trader.models import Trader
from .models import RelationShip
from .serializers import RelationShipSerializer
from order.models import Order
from back.cache_utils import safe_cache_delete, safe_cache_delete_pattern


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def invest(request):
    """
    Non-Custodial Escrow Capital Allocation:
    1. Validates investor Demat verification.
    2. Verifies investor has sufficient balance in Customer.balance.
    3. Deducts amount from Customer.balance (free liquid funds).
    4. Locks amount into Relationship Escrow (allocated_capital & available_cash).
    Trader has ZERO withdrawal access; funds can only be used for buying shares on client's behalf.
    """
    # Demat Verification Gate
    from broker.models import UserBrokerAccount
    broker_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
    if not broker_acc or not broker_acc.access_token:
        return Response({
            "response": "Demat verification required. You must connect and verify your Upstox Demat account before allocating capital.",
            "requires_demat_verification": True
        }, status=status.HTTP_403_FORBIDDEN)

    try:
        trader_id = request.data.get("trader_id")
        amount = int(request.data.get("amount", 0))
        if not trader_id or amount <= 0:
            return Response({'response': "Please provide a valid allocation amount (minimum ₹1)."}, status=status.HTTP_400_BAD_REQUEST)
        
        cust = Customer.objects.get(user=request.user)
        trader = Trader.objects.get(id=trader_id)
        
        # Check if customer has hired this trader
        if not trader.clients.filter(id=cust.id).exists():
            return Response({'response': "You have to hire this trader first before allocating capital."}, status=status.HTTP_400_BAD_REQUEST)

        # Check client liquid wallet balance
        current_wallet = int(float(cust.balance or 0))
        if current_wallet < amount:
            return Response({
                'response': f"Insufficient liquid wallet balance. You have ₹{current_wallet:,}, but attempted to allocate ₹{amount:,}. Please add funds to your wallet first.",
                'wallet_balance': current_wallet,
                'required_amount': amount
            }, status=status.HTTP_400_BAD_REQUEST)

        # Deduct from customer's liquid balance
        cust.balance = current_wallet - amount
        cust.save()

        # Credit to segregated relationship escrow pool
        rel, _ = RelationShip.objects.get_or_create(trader=trader, cust=cust)
        rel.allocated_capital = (rel.allocated_capital or 0) + amount
        rel.available_cash = (rel.available_cash or 0) + amount
        rel.invested = rel.available_cash  # Backward compatibility
        rel.performance_fee_pct = trader.performance_fee_pct or 15
        rel.is_settled = False
        rel.save()

        # Invalidate Redis cache
        safe_cache_delete(f"freefinance:account:hires_list:{request.user.id}")
        safe_cache_delete_pattern(f"freefinance:trader:client_detail:*:{cust.id}")
        safe_cache_delete_pattern(f"freefinance:trader:clients:{trader.cust.user.id if trader.cust and trader.cust.user else '*'}")
        safe_cache_delete("freefinance:traders:marketplace")

        return Response({
            'response': f"Successfully locked ₹{amount:,} in Escrow for Trader @{trader.cust.user.username if trader.cust and trader.cust.user else 'Trader'}.",
            'allocated_capital': rel.allocated_capital,
            'available_cash': rel.available_cash,
            'wallet_balance': cust.balance
        }, status=status.HTTP_200_OK)

    except Customer.DoesNotExist:
        return Response({'response': "Customer profile not found."}, status=status.HTTP_404_NOT_FOUND)
    except Trader.DoesNotExist:
        return Response({'response': "Trader not found."}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'response': f"Internal allocation error: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST', 'GET'])
@permission_classes([IsAuthenticated])
def settle_relationship(request, trader_id=None):
    """
    Automated High-Water Mark Profit Settlement & Capital Release.
    Invoked when an investor revokes/releases a trader or closes the relationship.
    1. Liquidates/closes active stock positions at market value into cash.
    2. Computes total realized pool = available_cash + liquidated_positions.
    3. Computes net PnL = total_realized_pool - allocated_capital.
    4. If net PnL > 0:
       - Platform deducts trader's performance fee (e.g. 15%).
       - Trader receives fee in their balance & total_earnings.
       - Investor receives allocated_capital + (net_profit - trader_fee) directly in their wallet.
    5. If net PnL <= 0:
       - Trader fee is ₹0 (High-Water Mark protection).
       - Investor receives 100% of remaining pool in their wallet.
    6. Revokes trader execution access (removes from clients).
    """
    if not trader_id:
        trader_id = request.data.get("trader_id")

    if not trader_id:
        return Response({'response': "trader_id is required for settlement."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        cust = Customer.objects.get(user=request.user)
        trader = Trader.objects.get(id=trader_id)
        rel = RelationShip.objects.filter(cust=cust, trader=trader).first()

        if not rel:
            return Response({'response': "No active relationship found with this trader."}, status=status.HTTP_404_NOT_FOUND)

        # 1. Liquidate open stock orders at market valuation
        orders = rel.orders.all()
        liquidated_holdings_val = 0
        liquidated_positions_count = 0

        for order in list(orders):
            st = order.stock
            cur_price = st.price if st else (order.orderPrice or 100)
            qty = order.quantity or 0
            if qty > 0:
                pos_val = cur_price * qty
                liquidated_holdings_val += pos_val
                liquidated_positions_count += 1
            # Remove order from active relationship
            order.delete()

        # 2. Total realized escrow pool
        cash_available = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)
        total_realized_pool = cash_available + liquidated_holdings_val
        allocated_principal = rel.allocated_capital or rel.invested or total_realized_pool

        # 3. Compute Net PnL
        net_pnl = total_realized_pool - allocated_principal
        fee_pct = rel.performance_fee_pct or trader.performance_fee_pct or 15

        # 4. Profit-split calculation
        if net_pnl > 0:
            trader_fee = int(net_pnl * (fee_pct / 100.0))
            investor_payout = total_realized_pool - trader_fee
            
            # Credit performance fee to trader
            if trader.cust:
                trader_cust = trader.cust
                trader_cust.balance = int(float(trader_cust.balance or 0)) + trader_fee
                trader_cust.save()
            trader.total_earnings = (trader.total_earnings or 0) + trader_fee
            trader.save()
        else:
            trader_fee = 0
            investor_payout = total_realized_pool

        # 5. Return net funds directly to investor's main wallet
        cust_balance = int(float(cust.balance or 0))
        cust.balance = cust_balance + investor_payout
        cust.save()

        # 6. Record settlement in relationship
        rel.is_settled = True
        rel.settled_at = timezone.now()
        rel.settlement_pnl = net_pnl
        rel.settlement_fee_paid = trader_fee
        rel.available_cash = 0
        rel.invested = 0
        rel.allocated_capital = 0
        rel.save()

        # 7. Revoke trader delegation
        trader.clients.remove(cust)
        trader.save()

        # Invalidate Redis caches
        safe_cache_delete("freefinance:traders:marketplace")
        safe_cache_delete(f"freefinance:trader:profile:{trader.id}")
        safe_cache_delete(f"freefinance:account:hires_list:{request.user.id}")
        safe_cache_delete_pattern(f"freefinance:trader:client_detail:*:{cust.id}")
        safe_cache_delete_pattern(f"freefinance:trader:clients:{trader.cust.user.id if trader.cust and trader.cust.user else '*'}")

        trader_name = trader.cust.user.username if trader.cust and trader.cust.user else "Trader"
        return Response({
            'response': f"Trader @{trader_name} successfully released and settled. ₹{investor_payout:,} has been safely returned to your wallet.",
            'settlement_summary': {
                'trader': trader_name,
                'allocated_capital': allocated_principal,
                'liquidated_positions_count': liquidated_positions_count,
                'liquidated_positions_val': liquidated_holdings_val,
                'escrow_cash_pool': cash_available,
                'total_realized_pool': total_realized_pool,
                'net_pnl': net_pnl,
                'performance_fee_pct': fee_pct,
                'trader_fee_paid': trader_fee,
                'investor_payout': investor_payout,
                'updated_wallet_balance': cust.balance
            }
        }, status=status.HTTP_200_OK)

    except Customer.DoesNotExist:
        return Response({'response': "Customer profile not found."}, status=status.HTTP_404_NOT_FOUND)
    except Trader.DoesNotExist:
        return Response({'response': "Trader not found."}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'response': f"Settlement failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
