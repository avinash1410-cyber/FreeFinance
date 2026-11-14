from rest_framework.views import APIView
import json
from account.models import Customer
from design.models import Design
from design.serializers import DesignSerilaizer
from .models import Trader
from .serializers import TraderSerializer,TraderClientSerializer
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from account.serializers import CustomerSerializer
from rest_framework import status
from relationship.models import RelationShip
from relationship.serializers import RelationShipSerializer
from stock.models import Stock
from order.models import Order
from order.serializers import OrderSerializer
from back.cache_utils import safe_cache_get, safe_cache_set, safe_cache_delete, safe_cache_delete_pattern




class TraderClientAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk=None):
        if pk:
            user_id = request.user.id
            cache_key = f"freefinance:trader:client_detail:{user_id}:{pk}"
            cached_data = safe_cache_get(cache_key)
            if cached_data is not None:
                res = Response({"response": cached_data}, status=status.HTTP_200_OK)
                res["X-Cache"] = "HIT"
                return res

            try:
                cust = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cust)
                client = Customer.objects.get(id=pk)

                rel, _ = RelationShip.objects.get_or_create(trader=trader, cust=client, defaults={
                    'invested': client.balance or 100000,
                    'Turnout': client.balance or 100000
                })
                serializer = RelationShipSerializer(rel)
                data = dict(serializer.data)

                # Compute rich live performance analytics
                invested = rel.allocated_capital or rel.invested or 100000
                cash_balance = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)
                orders = rel.orders.all()
                holdings_val = 0
                cost_basis = 0
                winning_trades = 0

                orders_enriched = []
                for o in orders:
                    st = o.stock
                    cur_price = st.price if st else (o.orderPrice or 100)
                    buy_price = o.orderPrice or cur_price
                    qty = o.quantity or 1

                    cur_val = cur_price * qty
                    cost_val = buy_price * qty
                    pnl = cur_val - cost_val
                    pnl_pct = round((pnl / cost_val) * 100, 2) if cost_val else 0

                    holdings_val += cur_val
                    cost_basis += cost_val

                    if pnl >= 0:
                        winning_trades += 1

                    o_dict = OrderSerializer(o).data
                    o_dict['current_price'] = cur_price
                    o_dict['buy_price'] = buy_price
                    o_dict['current_value'] = cur_val
                    o_dict['pnl'] = pnl
                    o_dict['pnl_pct'] = pnl_pct
                    orders_enriched.append(o_dict)

                current_valuation = holdings_val + cash_balance
                profit_loss = current_valuation - invested
                profit_loss_pct = round((profit_loss / invested) * 100, 2) if invested else 0
                win_rate = round((winning_trades / len(orders)) * 100) if orders else 100

                data['invested'] = invested
                data['allocated_capital'] = invested
                data['cash_balance'] = cash_balance
                data['available_cash'] = cash_balance
                data['holdings_valuation'] = holdings_val
                data['current_valuation'] = current_valuation
                data['profit_loss'] = profit_loss
                data['profit_loss_pct'] = profit_loss_pct
                data['performance_fee_pct'] = rel.performance_fee_pct or trader.performance_fee_pct or 15
                data['win_rate'] = win_rate
                data['orders'] = orders_enriched

                safe_cache_set(cache_key, data, timeout=60)
                res = Response({"response": data}, status=status.HTTP_200_OK)
                res["X-Cache"] = "MISS"
                return res
            except Trader.DoesNotExist:
                return Response({"response": "No Trader Found for this user"}, status=status.HTTP_404_NOT_FOUND)
            except Customer.DoesNotExist:
                return Response({"response": "Client not found"}, status=status.HTTP_404_NOT_FOUND)
        else:
            cache_key = "freefinance:traders:marketplace"
            cached_data = safe_cache_get(cache_key)
            if cached_data is not None:
                res = Response(cached_data, status=status.HTTP_200_OK)
                res["X-Cache"] = "HIT"
                return res

            data = Trader.objects.all()
            serializer = TraderSerializer(data, many=True)
            safe_cache_set(cache_key, serializer.data, timeout=180)
            res = Response(serializer.data)
            res["X-Cache"] = "MISS"
            return res
        





# class TraderClientAPIView(APIView):
#     def get(self, request, pk=None):
#         if pk:
#             print(pk)
#             try:
#                 cust = Customer.objects.get(user=request.user)
#                 trader = Trader.objects.get(cust=cust)
#                 client = Customer.objects.get(id=pk)
#                 rel = RelationShip.objects.get(trader=trader, cust=client)
#                 serializer = RelationShipSerializer(rel)
#                 return Response(serializer.data)
#             except Trader.DoesNotExist:
#                 return Response({"Message": "No Trader Found for this user"}, status=status.HTTP_404_NOT_FOUND)
#             except RelationShip.DoesNotExist:
#                 return Response({"Message": "No Relationship found between trader and client"}, status=status.HTTP_404_NOT_FOUND)
#         else:
#             data = Trader.objects.all()
#             serializer = TraderSerializer(data, many=True)
#             return Response(serializer.data)
        





class TraderProfileAPIView(APIView):
    def get(self, request, pk=None, format=None):
        if pk:
            cache_key = f"freefinance:trader:profile:{pk}"
            cached_data = safe_cache_get(cache_key)
            if cached_data is not None:
                res = Response(cached_data, status=status.HTTP_200_OK)
                res["X-Cache"] = "HIT"
                return res

            try:
                data = Trader.objects.get(id=pk)
                serializer = TraderSerializer(data)
                safe_cache_set(cache_key, serializer.data, timeout=180)
                res = Response(serializer.data, status=status.HTTP_200_OK)
                res["X-Cache"] = "MISS"
                return res
            except Trader.DoesNotExist:
                return Response({"response":"No Any Trader Found from this id"}, status=status.HTTP_404_NOT_FOUND)
        else:
            cache_key = "freefinance:traders:marketplace"
            cached_data = safe_cache_get(cache_key)
            if cached_data is not None:
                res = Response(cached_data, status=status.HTTP_200_OK)
                res["X-Cache"] = "HIT"
                return res

            data = Trader.objects.all()
            serializer = TraderSerializer(data, many=True)
            safe_cache_set(cache_key, serializer.data, timeout=180)
            res = Response(serializer.data, status=status.HTTP_200_OK)
            res["X-Cache"] = "MISS"
            return res



class MyTraderProfileAPIView(APIView):
    def get(self, request):
        try:
            cust = Customer.objects.get(user=request.user)
            trader_instance = Trader.objects.get(cust=cust)
            serializer = TraderSerializer(instance=trader_instance)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Trader.DoesNotExist:
            return Response({"response": "No Trader Found for this user"}, status=status.HTTP_404_NOT_FOUND)




class My_Clients_TraderAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        user_id = request.user.id
        cache_key = f"freefinance:trader:clients:{user_id}"
        cached_data = safe_cache_get(cache_key)
        if cached_data is not None:
            res = Response(cached_data, status=status.HTTP_200_OK)
            res["X-Cache"] = "HIT"
            return res

        try:
            cust = Customer.objects.get(user=request.user)
            trader = Trader.objects.filter(cust=cust).first()
            if not trader:
                return Response([], status=status.HTTP_200_OK)

            # If trader has no clients, auto-seed dummy clients so they can immediately test
            if trader.clients.count() == 0:
                try:
                    from back.seed_dummy_clients import ensure_dummy_clients_for_trader
                    ensure_dummy_clients_for_trader(trader)
                except Exception as seed_err:
                    print("Auto-seed error:", seed_err)

            clients = trader.clients.all()
            clients_list = []

            for client_cust in clients:
                serializer = CustomerSerializer(client_cust)
                item = dict(serializer.data)

                # Fetch relationship data
                rel = RelationShip.objects.filter(trader=trader, cust=client_cust).first()
                if rel:
                    invested = rel.allocated_capital or rel.invested or 100000
                    cash_balance = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)
                    orders = rel.orders.all()
                    orders_count = orders.count()
                    holdings_val = sum((o.stock.price if o.stock else (o.orderPrice or 100)) * (o.quantity or 1) for o in orders)

                    current_valuation = holdings_val + cash_balance
                    profit_loss = current_valuation - invested
                    profit_loss_pct = round((profit_loss / invested) * 100, 2) if invested else 0

                    item['invested'] = invested
                    item['allocated_capital'] = invested
                    item['available_cash'] = cash_balance
                    item['holdings_valuation'] = holdings_val
                    item['current_valuation'] = current_valuation
                    item['profit_loss'] = profit_loss
                    item['profit_loss_pct'] = profit_loss_pct
                    item['performance_fee_pct'] = rel.performance_fee_pct or trader.performance_fee_pct or 15
                    item['orders_count'] = orders_count
                    item['relationship_id'] = rel.id
                else:
                    item['invested'] = client_cust.balance or 50000
                    item['current_valuation'] = client_cust.balance or 50000
                    item['profit_loss'] = 0
                    item['profit_loss_pct'] = 0.0
                    item['orders_count'] = 0

                clients_list.append(item)

            safe_cache_set(cache_key, clients_list, timeout=60)
            res = Response(clients_list, status=status.HTTP_200_OK)
            res["X-Cache"] = "MISS"
            return res
        except Exception as e:
            print("Error in My_Clients_TraderAPIView:", e)
            return Response([], status=status.HTTP_200_OK)









        

from django.db.models import Q

class TraderClientBuyAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk=None):
        if pk:
            try:
                client = Customer.objects.get(id=pk)
                cust = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cust)
            except (Customer.DoesNotExist, Trader.DoesNotExist):
                return Response({'response': 'Trader or client profile not found.'}, status=status.HTTP_404_NOT_FOUND)

            if not trader.is_verified:
                return Response({'response': 'Trader is not verified via Upstox Demat. Trading actions are disabled until verified.', 'requires_demat_verification': True}, status=status.HTTP_403_FORBIDDEN)
            
            stock_id = request.data.get("stock_id")
            amount = int(request.data.get("amount", 0))
            try:
                stock = Stock.objects.get(id=stock_id)
            except Stock.DoesNotExist:
                return Response({'response': 'Selected stock does not exist.'}, status=status.HTTP_404_NOT_FOUND)

            stock_price = int(stock.price)
            if amount < stock_price:
                return Response({'response': f'Allocation too low: ₹{amount}. Minimum 1 share of {stock.name} is ₹{stock_price}.'}, status=status.HTTP_400_BAD_REQUEST)

            quantity = amount // stock_price
            actual_cost = quantity * stock_price

            try:
                rel = RelationShip.objects.get(cust=client, trader=trader)
            except RelationShip.DoesNotExist:
                return Response({'response': 'No active relationship found between trader and this client.'}, status=status.HTTP_404_NOT_FOUND)

            available_cash = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)
            if available_cash < actual_cost:
                return Response({
                    'response': f"Insufficient Escrow Cash. Client's available escrow cash is ₹{available_cash:,}, but this order costs ₹{actual_cost:,}. Investor must allocate more capital.",
                    'available_cash': available_cash,
                    'required_cost': actual_cost
                }, status=status.HTTP_400_BAD_REQUEST)

            # Deduct from client's escrow available cash
            rel.available_cash = available_cash - actual_cost
            rel.invested = rel.available_cash
            rel.save()

            # Record client's stock order
            order = Order.objects.create(
                quantity=quantity,
                amount=actual_cost,
                orderPrice=stock_price,
                cust=client,
                stock=stock,
                buy=trader,
                sell=False
            )
            rel.orders.add(order)
            rel.save()

            # Invalidate Redis cache
            safe_cache_delete(f"freefinance:trader:client_detail:{request.user.id}:{pk}")
            safe_cache_delete(f"freefinance:trader:clients:{request.user.id}")
            if client.user:
                safe_cache_delete(f"freefinance:account:hires_list:{client.user.id}")

            return Response({
                'response': f'Successfully executed trade: Bought {quantity} shares of {stock.name} for ₹{actual_cost:,} on behalf of {client.user.username if client.user else "client"}. Escrow cash remaining: ₹{rel.available_cash:,}.',
                'quantity': quantity,
                'total_cost': actual_cost,
                'available_cash': rel.available_cash
            }, status=status.HTTP_200_OK)


class TraderClientOrderAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk=None):
        if pk:
            client = Customer.objects.get(id=pk)
            cust = Customer.objects.get(user=request.user)
            trader = Trader.objects.get(cust=cust)
            rel = RelationShip.objects.get(cust=client, trader=trader)
            order = rel.orders.all()
            serializer = OrderSerializer(order, many=True)
            return Response({'response': serializer.data}, status=status.HTTP_200_OK)


class TraderClientSellAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk=None):
        if pk:
            try:
                client = Customer.objects.get(id=pk)
                cust = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cust)
            except (Customer.DoesNotExist, Trader.DoesNotExist):
                return Response({'response': 'Trader or client profile not found.'}, status=status.HTTP_404_NOT_FOUND)

            if not trader.is_verified:
                return Response({'response': 'Trader is not verified via Upstox Demat. Selling actions on behalf of clients are disabled until verified.', 'requires_demat_verification': True}, status=status.HTTP_403_FORBIDDEN)
            
            order_id = request.data.get("order_id")
            quantity = int(request.data.get("quantity", 0))

            try:
                order = Order.objects.get(id=order_id, cust=client)
            except Order.DoesNotExist:
                return Response({"response": "Active client order not found."}, status=status.HTTP_404_NOT_FOUND)

            quantity_have = int(order.quantity or 0)
            if quantity_have <= 0 or quantity <= 0:
                return Response({'response': "Invalid sell quantity requested."}, status=status.HTTP_400_BAD_REQUEST)

            if quantity > quantity_have:
                return Response({'response': f"Cannot sell {quantity} shares. Client only holds {quantity_have} shares."}, status=status.HTTP_400_BAD_REQUEST)

            stock = order.stock
            stock_price = stock.price if stock else (order.orderPrice or 100)
            proceeds = int(stock_price * quantity)

            # Credit proceeds back to Client's Escrow Available Cash
            try:
                rel = RelationShip.objects.get(cust=client, trader=trader)
            except RelationShip.DoesNotExist:
                return Response({'response': 'No active relationship found between trader and this client.'}, status=status.HTTP_404_NOT_FOUND)

            rel.available_cash = (rel.available_cash or 0) + proceeds
            rel.invested = rel.available_cash
            rel.save()

            new_quantity = quantity_have - quantity
            if new_quantity == 0:
                rel.orders.remove(order)
                order.delete()
            else:
                order.quantity = new_quantity
                order.amount = new_quantity * (order.orderPrice or stock_price)
                order.save()

            company = stock.name if stock else "Stock"

            # Invalidate Redis cache
            safe_cache_delete(f"freefinance:trader:client_detail:{request.user.id}:{pk}")
            safe_cache_delete(f"freefinance:trader:clients:{request.user.id}")
            if client.user:
                safe_cache_delete(f"freefinance:account:hires_list:{client.user.id}")

            return Response({
                'response': f"Successfully sold {quantity} shares of {company} on behalf of {client.user.username if client.user else 'client'}. ₹{proceeds:,} credited back to escrow trading pool.",
                'sold_quantity': quantity,
                'proceeds': proceeds,
                'available_cash': rel.available_cash
            }, status=status.HTTP_200_OK)
        return Response({"response": "Request Not allowed"}, status=status.HTTP_400_BAD_REQUEST)





# class TraderOptions(APIView):
#     # permission_classes=[IsAuthenticated]
#     def get(self,request,pk=None):
#         if pk==None:
#             cust=Customer.objects.get(user=request.user)
#             artist=Trader.objects.get(cust=cust)
#         else:
#             artist=Trader.objects.get(id=pk)
#         design=Design.objects.filter(artist=artist)
#         srlzr=DesignSerilaizer(design,many=True)
#         return Response(srlzr.data)





# class AddDataAPIView(APIView):
#     permission_classes=[IsAuthenticated]
#     def post(self,request):
#         design=request.data['design']
#         img=request.data['image']
#         cust=Customer.objects.get(user=request.user)
#         artist=Artist.objects.get(cust=cust)
#         if artist!=None:
#             design=Design.objects.create(design=design,image=img,artist=artist)
#             design.save()
#             return Response({"Message":"Done"})
#         else:
#             return Response({"Message":"Be an artist first"})
#     def get(self,request):
#         return Response({"design":"","image":""})