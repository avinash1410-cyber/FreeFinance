from rest_framework import generics
# Create your views here.
from rest_framework.views import APIView
from rest_framework import status

from trader.models import Trader
from trader.serializers import TraderSerializer
from .models import Customer

from relationship.models import RelationShip
from stock.models import Stock
from stock.serializers import StockSerializer
from order.models import Order
from order.serializers import OrderSerializer
from back.cache_utils import safe_cache_get, safe_cache_set, safe_cache_delete, safe_cache_delete_pattern, get_redis_info


from watchlist.models import Watchlist
from watchlist.serializers import WatchlistSerializer


from django.shortcuts import get_object_or_404
from .serializers import ChangePasswordSerializer, CustomerSerializer
from rest_framework.response import Response
from django.contrib.auth import authenticate,login,logout
from django.contrib.auth.models import User
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated

from django.db.models import Q





from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status







@api_view(('GET','POST'))
def register_page(request):
    if request.method == "POST":
        userName = request.data.get('username', '').strip()
        userPass = request.data.get('password')
        userMail = request.data.get('email', '').strip().lower()
        phone = request.data.get('phone', '').strip()
        address = request.data.get('add', '')

        if not userMail:
            return Response({"error": "Email address is required"}, status=status.HTTP_400_BAD_REQUEST)
        if not phone:
            return Response({"error": "Phone number is required"}, status=status.HTTP_400_BAD_REQUEST)
        if not userPass:
            return Response({"error": "Password is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Unique Email validation
        if User.objects.filter(email__iexact=userMail).exists():
            return Response({"error": "An account with this email address already exists. Please sign in instead."}, status=status.HTTP_400_BAD_REQUEST)

        # Unique Phone validation
        if Customer.objects.filter(phone=phone).exists():
            return Response({"error": "An account with this phone number already exists. Please sign in instead."}, status=status.HTTP_400_BAD_REQUEST)

        # Handle common names: if username is blank, use email prefix
        if not userName:
            userName = userMail.split('@')[0]

        # Allow common display names: ensure underlying username uniqueness without blocking user
        base_username = userName
        counter = 1
        while User.objects.filter(username=userName).exists():
            userName = f"{base_username}_{counter}"
            counter += 1

        user = User.objects.create_user(username=userName, email=userMail, password=userPass)
        user.first_name = base_username
        user.save()

        cust = Customer.objects.create(
            user=user,
            add=address,
            phone=phone,
            balance=0
        )
        return Response({
            "response": "Registration done",
            "message": "Account created successfully",
            "username": userName,
            "email": userMail,
            "phone": phone
        }, status=status.HTTP_201_CREATED)
    return Response({"username":"","password":"","email":"","phone":"","add":""})


@api_view(('GET','POST'))
def login_page(request):
    print("IN LOGIN")
    if request.method == "POST":
        username = request.data['username']
        password=request.data['password']
        print(request.user)
        user=authenticate(request,username=username,password=password)
        if user is not None:
            login(request,user)
            print(request.user)
            return Response({"response":"Login done"})
        else:
            return Response({"response":"Invalid Credentials"})
    return Response({"username":"","password":""})



@api_view(('GET',))
def logout_page(request):
    logout(request)
    return Response({'response':"Logged out"})




class update_trader(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        cust = get_object_or_404(Customer, user=request.user)
        from broker.models import UserBrokerAccount
        broker_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
        if not broker_acc or not broker_acc.access_token:
            return Response({
                'response': 'Verification Required: You must connect and verify your Upstox Demat account before registering as a Trader.',
                'is_verified': False,
                'requires_demat_verification': True
            }, status=status.HTTP_403_FORBIDDEN)

        trader, created = Trader.objects.get_or_create(cust=cust, defaults={
            'Trader': True,
            'is_verified': True,
            'upstox_ucc': broker_acc.broker_user_id or 'UPSTOX-VERIFIED'
        })
        if not created:
            trader.Trader = True
            trader.is_verified = True
            trader.upstox_ucc = broker_acc.broker_user_id or 'UPSTOX-VERIFIED'
            trader.save()
            return Response({'response': f'Trader verified via Upstox Demat ({trader.upstox_ucc})', 'is_verified': True}, status=status.HTTP_200_OK)

        return Response({'response': f'Trader Registered & Verified successfully via Upstox Demat ({trader.upstox_ucc})', 'is_verified': True}, status=status.HTTP_201_CREATED)



class CustomerAPIView(APIView):
    permission_classes=[IsAuthenticated]
    def get(self, request, pk=None, format=None):
        data = Customer.objects.get(user=request.user)
        serializer = CustomerSerializer(data)
        return Response(serializer.data)


class ChangePasswordView(generics.UpdateAPIView):
    """
    An endpoint for changing password.
    """
    serializer_class = ChangePasswordSerializer()
    model = User
    permission_classes = (IsAuthenticated,)

    def get_object(self, queryset=None):
        obj = self.request.user
        return obj

    def update(self, request, *args, **kwargs):
        self.object = self.get_object()
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            # Check old password
            if not self.object.check_password(serializer.data.get("old_password")):
                return Response({"old_password": ["Wrong password."]}, status=status.HTTP_400_BAD_REQUEST)
            # set_password also hashes the password that the user will get
            self.object.set_password(serializer.data.get("new_password"))
            self.object.save()
            response = {
                'status': 'success',
                'code': status.HTTP_200_OK,
                'message': 'Password updated successfully',
                'data': []
            }
            return Response(response)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def testEndPoint(request):
    if request.method == 'GET':
        data = f"{request.user}"
        return Response({'response': data}, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        text = request.POST.get('text')
        data = f'Congratulations, your API just responded to the POST request with text: {text}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    return Response({}, status=status.HTTP_400_BAD_REQUEST)



@api_view(['POST'])
@permission_classes([IsAuthenticated])
def addBalance(request):
    amount = request.data.get('amount')
    if not amount:
        return Response({'response': 'Amount is required'}, status=status.HTTP_400_BAD_REQUEST)

    cust = Customer.objects.get(user=request.user)
    previous_balance = cust.balance
    previous_balance = int(previous_balance) if previous_balance else 0
    print("Previous Balance")
    print(previous_balance)
    new_balance = int(amount) + previous_balance
    cust.balance = new_balance
    cust.save()
    data = f'Congratulations, your new balance is: {new_balance}'
    return Response({'response': data}, status=status.HTTP_200_OK)



@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def withdrawBalance(request):
    amount = request.data.get('amount')
    if not amount:
        return Response({'response': 'Amount is required'}, status=status.HTTP_400_BAD_REQUEST)
    cust=Customer.objects.get(user=request.user)
    previous_balance=cust.balance
    previous_balance = int(previous_balance) if previous_balance else 0
    new_balance=previous_balance-int(amount)
    if new_balance<0:
        data = f'Sorry, you can not withdraw more than {previous_balance}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    cust.balance=new_balance
    cust.save()
    data = f'Congratulations, your new balance is: {new_balance}'
    return Response({'response': data}, status=status.HTTP_200_OK)


@api_view(['POST',])
@permission_classes([IsAuthenticated])
def buyStock(request):
    if request.method == 'POST':
        # Demat Verification Gate
        from broker.models import UserBrokerAccount
        broker_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
        if not broker_acc or not broker_acc.access_token:
            return Response({
                "response": "Demat verification required. You must connect and verify your Upstox Demat account to perform trades.",
                "requires_demat_verification": True
            }, status=status.HTTP_403_FORBIDDEN)

        stock_id = request.data.get("stock_id")
        try:
            order_price = float(request.data.get("order_price") or 0)
        except (ValueError, TypeError):
            order_price = 0.0
        try:
            quantity = int(float(request.data.get("quantity") or 0))
        except (ValueError, TypeError):
            quantity = 0
        client = request.data.get("client")
        client_id = request.data.get("client_id")
        cust = None
        trader = None
        amount = round(quantity * order_price, 2)
        if client:
            try:
                cust = Customer.objects.get(id=client_id)
                cur = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cur)
            except Customer.DoesNotExist:
                    return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
            except Trader.DoesNotExist:
                    return Response({"response": "Please Upgrade to Trader First"}, status=status.HTTP_400_BAD_REQUEST)
            except Exception as e:
                    return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        else:
            print("No Any tradre involve")
            try:
                cust = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cust)
            except Customer.DoesNotExist:
                    return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
            except Trader.DoesNotExist:
                    return Response({"response": "Please Upgrade to Trader First"}, status=status.HTTP_400_BAD_REQUEST)
            except Exception as e:
                    return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        print(trader)
        print(cust)

        try:
            stock = Stock.objects.get(id=stock_id)
            print(stock)

            # Route execution to Exchange Matching Engine
            from stock.exchange_client import ExchangeClient
            exch_res = ExchangeClient.execute_order(
                client_id=cust.id,
                client_order_id=f"BUY-{cust.id}-{stock.id}-{int(quantity)}",
                symbol=stock.name,
                side="BUY",
                quantity=quantity,
                order_type="LIMIT" if order_price else "MARKET",
                price=float(order_price) if order_price else None
            )

            if exch_res.get("status") == "REJECTED":
                reason = exch_res.get("rejection_reason", "Exchange rejected order")
                return Response({'response': f"Exchange Rejection: {reason}"}, status=status.HTTP_400_BAD_REQUEST)

            executed_price = exch_res.get("execution_price", order_price or stock.price)

            # Sync order execution with linked Demat Broker if available
            try:
                from broker.models import UserBrokerAccount
                from broker.services.upstox_service import UpstoxBrokerService
                if cust and cust.user:
                    b_acc = UserBrokerAccount.objects.filter(user=cust.user, is_active=True).first()
                    if b_acc:
                        UpstoxBrokerService.place_order(
                            access_token=b_acc.access_token,
                            symbol=stock.name,
                            quantity=quantity,
                            side="BUY",
                            order_type="LIMIT" if order_price else "MARKET",
                            price=float(executed_price) if executed_price else 0.0,
                            is_sandbox=b_acc.is_sandbox
                        )
            except Exception as b_err:
                print(f"[Broker BUY Order Sync Warning]: {b_err}")

            try:
                order = Order.objects.get(cust=cust, stock=stock, buy=trader)
                print("A Previous Order Already exist")

                previous_quantity = order.quantity
                previous_quantity = int(previous_quantity) if previous_quantity else 0
                order.quantity = previous_quantity + quantity
                previous_amount = order.amount
                previous_amount = int(previous_amount) if previous_amount else 0
                order.amount = int(round(previous_amount + amount))
                avg_price = int(round((previous_amount + amount) / (previous_quantity + quantity)))
                order.orderPrice = avg_price
                order.save()
            except Order.DoesNotExist:
                print("Have to Create a new Order")
                order = Order.objects.create(
                    quantity=quantity,
                    amount=int(round(amount)),
                    cust=cust,
                    stock=stock,
                    buy=trader,
                    orderPrice=int(round(float(executed_price)))
                )

            if client:
                rel, _ = RelationShip.objects.get_or_create(cust=cust, trader=trader)
                rel.orders.add(order)
                previous_balance = rel.invested
                previous_balance = int(previous_balance) if previous_balance else 0
                rel.invested = previous_balance - amount
                rel.save()
            
            data = "Successful"
            return Response({'response': data}, status=status.HTTP_200_OK)

        except Stock.DoesNotExist:
            return Response({"response": "Invalid stock_id"}, status=status.HTTP_400_BAD_REQUEST)
        except Customer.DoesNotExist:
            return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
        except Trader.DoesNotExist:
            return Response({"response": "Invalid trader"}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({"response": "Request Not allowed"}, status=status.HTTP_400_BAD_REQUEST)






























@api_view(['POST',])
@permission_classes([IsAuthenticated])
def sellStock(request):
    if request.method == 'POST':
        # Demat Verification Gate
        from broker.models import UserBrokerAccount
        broker_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
        if not broker_acc or not broker_acc.access_token:
            return Response({
                "response": "Demat verification required. You must connect and verify your Upstox Demat account to perform trades.",
                "requires_demat_verification": True
            }, status=status.HTTP_403_FORBIDDEN)

        stock_id = request.data.get("stock_id")
        try:
            order_price = float(request.data.get("order_price") or 0)
        except (ValueError, TypeError):
            order_price = 0.0
        try:
            quantity = int(float(request.data.get("quantity") or 0))
        except (ValueError, TypeError):
            quantity = 0
        client = request.data.get("client")
        client_id = request.data.get("client_id")
        cust = None
        trader = None
        amount = round(quantity * order_price, 2)

        if client:
            try:
                cust = Customer.objects.get(id=client_id)
                cur = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cur)
            except Customer.DoesNotExist:
                    return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
            except Trader.DoesNotExist:
                    return Response({"response": "Please Upgrade to Trader First"}, status=status.HTTP_400_BAD_REQUEST)
            except Exception as e:
                    return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        else:
            print("No Any tradre involve")
            try:
                cust = Customer.objects.get(user=request.user)
                trader = Trader.objects.get(cust=cust)
            except Customer.DoesNotExist:
                    return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
            except Trader.DoesNotExist:
                    return Response({"response": "Please Upgrade to Trader First"}, status=status.HTTP_400_BAD_REQUEST)
            except Exception as e:
                    return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        print(trader)
        print(cust)

        try:
            stock = Stock.objects.get(id=stock_id)
            product_type = str(request.data.get("product_type", "delivery")).lower()
            buyorder = Order.objects.filter(cust=cust, stock=stock, buy=trader, sell=False).first()
            previous_quantity = buyorder.quantity if buyorder else 0
            previous_quantity = int(previous_quantity) if previous_quantity else 0
            if product_type != 'intraday' and (previous_quantity - quantity) < 0:
                return Response({"response": f"You hold {previous_quantity} shares of {stock.name}. You cannot sell shares you do not own for Delivery (CNC)."}, status=status.HTTP_400_BAD_REQUEST)

            # Route execution to Exchange Matching Engine
            from stock.exchange_client import ExchangeClient
            exch_res = ExchangeClient.execute_order(
                client_id=cust.id,
                client_order_id=f"SELL-{cust.id}-{stock.id}-{int(quantity)}",
                symbol=stock.name,
                side="SELL",
                quantity=quantity,
                order_type="MARKET",
                price=float(order_price) if order_price else None
            )

            if exch_res.get("status") == "REJECTED":
                reason = exch_res.get("rejection_reason", "Exchange rejected order")
                return Response({'response': f"Exchange Rejection: {reason}"}, status=status.HTTP_400_BAD_REQUEST)

            executed_price = exch_res.get("execution_price", order_price or stock.price)

            # Sync SELL order execution with linked Demat Broker if available
            try:
                from broker.models import UserBrokerAccount
                from broker.services.upstox_service import UpstoxBrokerService
                if cust and cust.user:
                    b_acc = UserBrokerAccount.objects.filter(user=cust.user, is_active=True).first()
                    if b_acc:
                        UpstoxBrokerService.place_order(
                            access_token=b_acc.access_token,
                            symbol=stock.name,
                            quantity=quantity,
                            side="SELL",
                            order_type="MARKET",
                            price=float(executed_price) if executed_price else 0.0,
                            is_sandbox=b_acc.is_sandbox
                        )
            except Exception as b_err:
                print(f"[Broker SELL Order Sync Warning]: {b_err}")

            print("Have to Create a new Order")
            order = Order.objects.create(
                quantity=quantity,
                amount=int(round(amount)),
                cust=cust,
                stock=stock,
                buy=trader,
                orderPrice=int(round(float(executed_price))),
                sell=True
            )

            if client:
                rel, _ = RelationShip.objects.get_or_create(cust=cust, trader=trader)
                rel.orders.add(order)
                previous_balance = rel.invested
                previous_balance = int(previous_balance) if previous_balance else 0
                rel.invested = previous_balance + amount
                rel.save()            
            data = "Successful"
            return Response({'response': data}, status=status.HTTP_200_OK)
        except Stock.DoesNotExist:
            return Response({"response": "Invalid stock_id"}, status=status.HTTP_400_BAD_REQUEST)
        except Customer.DoesNotExist:
            return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
        except Trader.DoesNotExist:
            return Response({"response": "Invalid trader"}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    return Response({"response": "Request Not allowed"}, status=status.HTTP_400_BAD_REQUEST)


















# @api_view(['POST'])
# @permission_classes([IsAuthenticated])
# def sellStock(request, pk=None, id=None):
#     if request.method == 'POST':
#         stock_id = request.data.get("stock_id")
#         client = request.data.get("client")
#         client_id = request.data.get("client_id")
#         quantity = request.data.get("quantity")
#         order_price=request.data.get("order_price")
#         cust = None
#         trader = None

#         if client:
#             try:
#                 cust = Customer.objects.get(id=client_id)
#                 trader = Trader.objects.get(cust=cust)
#             except Customer.DoesNotExist:
#                 return Response({"response": "Invalid customer"}, status=status.HTTP_400_BAD_REQUEST)
#             except Trader.DoesNotExist:
#                 return Response({"response": "Invalid trader"}, status=status.HTTP_400_BAD_REQUEST)
#         else:
#             cust = Customer.objects.get(user=request.user)
#             trader = Trader.objects.get(cust=cust)
        
#         try:
#             stock = Stock.objects.get(id=stock_id)
#             order = Order.objects.get(cust=cust, stock_id=stock, buy=trader)

#             previous_quantity = order.quantity or 0
#             quantity_have = previous_quantity

#             if quantity_have <= 0:
#                 return Response({'response': f"You can't sell as you have {quantity_have} no of stocks, please buy first"}, status=status.HTTP_200_OK)

#             if quantity_have - int(quantity) < 0:
#                 return Response({'response': f"You can't sell as you have {quantity_have} no of stocks, please buy first and you are trying to sell {quantity} no of stocks, please decrease the quantity you want to sell"}, status=status.HTTP_200_OK)

#             new_quantity = max(0, quantity_have - int(quantity))

#             if new_quantity == 0:
#                 order.delete()
#             else:
#                 order.quantity = new_quantity
#                 order.save()





#             return Response({'response': 'Stocks sold successfully'}, status=status.HTTP_200_OK)

#         except Order.DoesNotExist:
#             return Response({'response': "No order exists for this stock"}, status=status.HTTP_400_BAD_REQUEST)
#         except Stock.DoesNotExist:
#             return Response({"response": "Invalid stock_id"}, status=status.HTTP_400_BAD_REQUEST)
#         except Exception as e:
#             return Response({"response": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

#     return Response({"response": "Method Not allowed"}, status=status.HTTP_405_METHOD_NOT_ALLOWED)





@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def buyOption(request):
    if request.method == 'GET':
        data = f"{request.user}"
        return Response({'response': data}, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        text = request.POST.get('text')
        data = f'Congratulation your API just responded to POST request with text: {text}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    return Response({}, status.HTTP_400_BAD_REQUEST)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def sellOption(request):
    if request.method == 'GET':
        data = f"{request.user}"
        return Response({'response': data}, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        text = request.POST.get('text')
        data = f'Congratulation your API just responded to POST request with text: {text}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    return Response({}, status.HTTP_400_BAD_REQUEST)


@api_view(('GET',))
@permission_classes([IsAuthenticated])
def hireTrader(request,pk=None):
    if pk:
        # Demat Verification Gate
        from broker.models import UserBrokerAccount
        broker_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
        if not broker_acc or not broker_acc.access_token:
            return Response({
                "response": "Demat verification required. You must connect and verify your Upstox Demat account before hiring traders.",
                "requires_demat_verification": True
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            trader=Trader.objects.get(id=pk)
            if not trader.is_verified:
                return Response({
                    "response": "This trader is unverified. Traders must be verified through Upstox Demat before accepting clients.",
                    "requires_demat_verification": True
                }, status=status.HTTP_400_BAD_REQUEST)

            cust=Customer.objects.get(user=request.user)
            trader.clients.add(cust)
            trader.save()
            rel = RelationShip.objects.create(
                    cust=cust,
                    trader=trader,
                )
            rel.save()

            # Invalidate Redis cache
            safe_cache_delete("freefinance:traders:marketplace")
            safe_cache_delete(f"freefinance:trader:profile:{pk}")
            safe_cache_delete(f"freefinance:account:hires_list:{request.user.id}")
            safe_cache_delete_pattern("freefinance:trader:clients")

            data = f'Congratulation you have Hire Mr {trader.cust.user.username}'
            return Response({'response': data}, status=status.HTTP_200_OK)
        except Trader.DoesNotExist:
            return Response({"response":"Trader Not Found With Given Id"},status=status.HTTP_404_NOT_FOUND)
    return Response({"response":"Please select a Trader whom u want to Hire"}, status.HTTP_400_BAD_REQUEST)


@api_view(('GET', 'POST'))
@permission_classes([IsAuthenticated])
def removeTrader(request, pk=None):
    if pk:
        from relationship.views import settle_relationship
        return settle_relationship(request, trader_id=pk)
    return Response({"response": "Please select a Trader whom you want to Release"}, status=status.HTTP_400_BAD_REQUEST)







@api_view(['POST'])
def search_trader(request):
    keyterm = request.data.get("key", "")
    print("_____________________________________________________-")
    print(keyterm)
    stocks = Stock.objects.filter(name__icontains=keyterm)
    traders = Trader.objects.filter(
        Q(cust__user__username__icontains=keyterm)).distinct()
    stock_serializer = StockSerializer(stocks, many=True)
    trader_serializer = TraderSerializer(traders, many=True)
    
    return Response({'stocks': stock_serializer.data, 'traders': trader_serializer.data}, status=status.HTTP_200_OK)




@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def seeRecordOfTrader(request,pk=None):
    if request.method == 'GET':
        data = f"{request.user}"
        return Response({'response': data}, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        id=pk
        trader=Trader.objects.get(id=pk)
        # data = f'Congratulation your API just responded to POST request with text: {text}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    return Response({}, status.HTTP_400_BAD_REQUEST)




@api_view(['GET',])
@permission_classes([IsAuthenticated])
def HiresList(request):
    if request.method == 'GET':
        user_id = request.user.id
        cache_key = f"freefinance:account:hires_list:{user_id}"
        cached_data = safe_cache_get(cache_key)
        if cached_data is not None:
            res = Response(cached_data, status=status.HTTP_200_OK)
            res["X-Cache"] = "HIT"
            return res

        cust = Customer.objects.get(user=request.user)
        data = Trader.objects.filter(clients=cust)
        from relationship.models import RelationShip

        hired_list = []
        for trader in data:
            item = TraderSerializer(trader).data
            rel = RelationShip.objects.filter(cust=cust, trader=trader).first()
            if rel:
                allocated = rel.allocated_capital or rel.invested or 0
                cash = rel.available_cash if rel.available_cash is not None else (rel.invested or 0)
                orders = rel.orders.all()
                holdings = sum((o.stock.price if o.stock else (o.orderPrice or 100)) * (o.quantity or 1) for o in orders)
                valuation = holdings + cash
                pnl = valuation - allocated
                pnl_pct = round((pnl / allocated) * 100, 2) if allocated else 0.0

                item['relationship'] = {
                    'allocated_capital': allocated,
                    'available_cash': cash,
                    'holdings_valuation': holdings,
                    'current_valuation': valuation,
                    'profit_loss': pnl,
                    'profit_loss_pct': pnl_pct,
                    'performance_fee_pct': rel.performance_fee_pct or trader.performance_fee_pct or 15,
                    'orders_count': orders.count(),
                    'is_settled': rel.is_settled
                }
            hired_list.append(item)

        safe_cache_set(cache_key, hired_list, timeout=60)
        res = Response(hired_list, status=status.HTTP_200_OK)
        res["X-Cache"] = "MISS"
        return res


@api_view(['GET'])
def redis_status_view(request):
    """Diagnostic endpoint to inspect live Redis cache metrics."""
    return Response(get_redis_info(), status=status.HTTP_200_OK)









@api_view(['POST'])
@permission_classes([IsAuthenticated])
def createWatchlist(request):
    name = request.data.get('name', '').strip()
    if not name:
        return Response({'error': 'Watchlist name cannot be empty'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        cust = Customer.objects.get(user=request.user)
    except Customer.DoesNotExist:
        return Response({'error': 'Customer does not exist'}, status=status.HTTP_404_NOT_FOUND)

    try:
        watchlist = Watchlist.objects.get(name__iexact=name, cust=cust)
        return Response({'response': f'Watchlist "{name}" already exists', 'id': watchlist.id, 'already_exists': True}, status=status.HTTP_200_OK)
    except Watchlist.DoesNotExist:
        watchlist = Watchlist.objects.create(name=name, cust=cust)
        serializer = WatchlistSerializer(watchlist)
        return Response({'response': f'Watchlist "{name}" created successfully', 'watchlist': serializer.data}, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def addToWatchlist(request, id=None):
    try:
        stock_id = request.data.get('stock_id')
        name = request.data.get('name', 'Favorites')
        name = str(name).strip() if name else 'Favorites'
        if not name:
            name = 'Favorites'

        if not stock_id:
            return Response({'error': 'stock_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        stock = None
        if str(stock_id).isdigit():
            stock = Stock.objects.filter(id=int(stock_id)).first()
        if not stock:
            stock = Stock.objects.filter(name__icontains=str(stock_id)).first()
        if not stock:
            return Response({'error': f'Stock "{stock_id}" does not exist'}, status=status.HTTP_404_NOT_FOUND)

        cust, _ = Customer.objects.get_or_create(user=request.user)
        watchlist, created = Watchlist.objects.get_or_create(name=name, cust=cust)

        if watchlist.stock.filter(id=stock.id).exists():
            return Response({
                'response': f'{stock.name} is already in watchlist "{name}"',
                'already_exists': True,
                'watchlist_id': watchlist.id,
                'watchlist_name': watchlist.name
            }, status=status.HTTP_200_OK)

        watchlist.stock.add(stock)
        watchlist.save()
        return Response({
            'response': f'Added {stock.name} to "{name}" successfully',
            'watchlist_id': watchlist.id,
            'watchlist_name': watchlist.name,
            'count': watchlist.stock.count()
        }, status=status.HTTP_201_CREATED)
    except Customer.DoesNotExist:
        return Response({'error': 'Customer does not exist'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def removeFromWatchlist(request):
    try:
        stock_id = request.data.get('stock_id')
        watchlist_id = request.data.get('watchlist_id')
        cust, _ = Customer.objects.get_or_create(user=request.user)

        stock = None
        if str(stock_id).isdigit():
            stock = Stock.objects.filter(id=int(stock_id)).first()
        else:
            stock = Stock.objects.filter(name__icontains=str(stock_id)).first()

        if not stock:
            return Response({'error': 'Stock not found'}, status=status.HTTP_404_NOT_FOUND)

        if watchlist_id:
            watchlists = Watchlist.objects.filter(id=watchlist_id, cust=cust)
        else:
            watchlists = Watchlist.objects.filter(cust=cust, stock=stock)

        for wl in watchlists:
            wl.stock.remove(stock)

        return Response({'response': f'Removed {stock.name} from watchlist'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE', 'POST'])
@permission_classes([IsAuthenticated])
def deleteWatchlist(request, pk):
    try:
        cust, _ = Customer.objects.get_or_create(user=request.user)
        watchlist = Watchlist.objects.get(id=pk, cust=cust)
        watchlist_name = watchlist.name
        watchlist.delete()
        return Response({'response': f'Watchlist "{watchlist_name}" deleted successfully'}, status=status.HTTP_200_OK)
    except Watchlist.DoesNotExist:
        return Response({'error': 'Watchlist not found'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def myWatchlist(request, pk=None):
    try:
        cust, _ = Customer.objects.get_or_create(user=request.user)
    except Exception:
        return Response([], status=status.HTTP_200_OK)

    if pk is None:
        watchlists = Watchlist.objects.filter(cust=cust).order_by('id')
        if not watchlists.exists():
            Watchlist.objects.create(name='Favorites', cust=cust)
            watchlists = Watchlist.objects.filter(cust=cust).order_by('id')
        serializer = WatchlistSerializer(watchlists, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    else:
        try:
            watchlist = Watchlist.objects.get(id=pk, cust=cust)
            serializer = WatchlistSerializer(watchlist)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Watchlist.DoesNotExist:
            return Response({'error': 'Watchlist not found with this id'}, status=status.HTTP_404_NOT_FOUND)



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def myStock(request, id=None):
    if request.method == 'GET':
        try:
            cust = Customer.objects.get(user=request.user)
            stocks = Order.objects.filter(cust=cust, sell=False)
            serializer = OrderSerializer(stocks, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Customer.DoesNotExist:
            return Response([], status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    return Response({'error': 'Request Method Not Allowed'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def stockPosition(request, stock_id):
    """Returns user's net holding quantity and status for a specific stock."""
    try:
        cust = Customer.objects.get(user=request.user)
        buy_orders = Order.objects.filter(cust=cust, stock_id=stock_id, sell=False)
        sell_orders = Order.objects.filter(cust=cust, stock_id=stock_id, sell=True)
        total_bought = sum(o.quantity or 0 for o in buy_orders)
        total_sold = sum(o.quantity or 0 for o in sell_orders)
        net_holding = max(0, total_bought - total_sold)

        # Also check linked Upstox broker holdings if active
        broker_holding = 0
        try:
            from broker.models import UserBrokerAccount
            from broker.services.upstox_service import UpstoxBrokerService
            b_acc = UserBrokerAccount.objects.filter(user=request.user, is_active=True).first()
            if b_acc and b_acc.access_token:
                b_holdings = UpstoxBrokerService.get_holdings(b_acc.access_token, is_sandbox=b_acc.is_sandbox)
                stock = Stock.objects.filter(id=stock_id).first()
                if stock and b_holdings:
                    for bh in b_holdings:
                        sym = bh.get("trading_symbol", "").upper()
                        if sym and sym in stock.name.upper():
                            broker_holding += bh.get("quantity", 0)
        except Exception:
            pass

        total_holding = max(net_holding, broker_holding)

        return Response({
            "stock_id": stock_id,
            "holding_quantity": total_holding,
            "platform_holding": net_holding,
            "broker_holding": broker_holding,
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"stock_id": stock_id, "holding_quantity": 0, "error": str(e)}, status=status.HTTP_200_OK)







@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def Status(request):
    if request.method == 'GET':
        data = f"{request.user}"
        return Response({'response': data}, status=status.HTTP_200_OK)
    elif request.method == 'POST':
        text = request.POST.get('text')
        data = f'Congratulation your API just responded to POST request with text: {text}'
        return Response({'response': data}, status=status.HTTP_200_OK)
    return Response({}, status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def rag_agent_chat(request):
    query = request.data.get('query', '').strip()
    if not query:
        return Response({"error": "Query cannot be empty"}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user if request.user and request.user.is_authenticated else None
    override_key = (
        request.headers.get('X-Groq-Api-Key')
        or request.data.get('groq_api_key')
        or None
    )
    if override_key:
        override_key = str(override_key).strip()
        from rag.models import validate_groq_api_key
        err = validate_groq_api_key(override_key)
        if err:
            return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

    from rag.service import RAGService
    result = RAGService.answer_query(query=query, user=user, groq_api_key=override_key)
    return Response(result, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_dossier_view(request):
    """
    Direct NoSQL JSON Document Endpoint:
    GET /account/dossier/
    Returns the persistent PostgreSQL JSONB document for the authenticated user.
    """
    from rag.profile_dossier import ProfileDossierBuilder
    from account.models import UserProfileDossier

    dossier_data = ProfileDossierBuilder.build_unified_dossier(request.user)
    dossier_obj = UserProfileDossier.objects.filter(user=request.user).first()

    return Response({
        "success": True,
        "user_id": request.user.id,
        "username": request.user.username,
        "storage_engine": "PostgreSQL 15 JSONB (Binary NoSQL)",
        "last_synced_at": dossier_obj.updated_at if dossier_obj else None,
        "dossier": dossier_data
    }, status=status.HTTP_200_OK)

