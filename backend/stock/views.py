from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import api_view
from django.db.models import Q
from .models import Stock
from .serializers import StockSerializer
from .exchange_client import ExchangeClient, extract_symbol


class Home(APIView):
    """
    Returns list of listed stocks synchronized with real-time Exchange quotes.
    """
    def get(self, request):
        try:
            stocks = Stock.objects.all()
            quotes_map = ExchangeClient.get_all_quotes()

            serialized = StockSerializer(stocks, many=True).data

            for item in serialized:
                sym = extract_symbol(item.get("name", ""))
                q = quotes_map.get(sym)
                if q:
                    item["price"] = q["last_price"]
                    item["change"] = q.get("change", 0.0)
                    item["p_change"] = q.get("p_change", 0.0)
                    item["day_high"] = q.get("high", q["last_price"])
                    item["day_low"] = q.get("low", q["last_price"])
                    item["volume"] = q.get("volume", 0)
                    item["upper_circuit"] = q.get("upper_circuit")
                    item["lower_circuit"] = q.get("lower_circuit")
                    item["exchange_timestamp"] = q.get("timestamp")

            return Response(serialized, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StockSearchAPIView(APIView):
    def get(self, request, query=None):
        try:
            stocks = Stock.objects.filter(Q(name__icontains=query))
            quotes_map = ExchangeClient.get_all_quotes()
            serialized = StockSerializer(stocks, many=True).data

            for item in serialized:
                sym = extract_symbol(item.get("name", ""))
                q = quotes_map.get(sym)
                if q:
                    item["price"] = q["last_price"]
                    item["change"] = q.get("change", 0.0)
                    item["p_change"] = q.get("p_change", 0.0)

            return Response(serialized)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StockAPIView(APIView):
    """
    Returns detailed Stock specifications augmented with live L1 Exchange quote.
    """
    def get(self, request, pk=None, format=None):
        try:
            stock = Stock.objects.get(id=pk)
            serializer = StockSerializer(stock)
            data = serializer.data

            sym = extract_symbol(stock.name)
            quote = ExchangeClient.get_quote(sym)
            if quote:
                data["price"] = quote["last_price"]
                data["change"] = quote.get("change", 0.0)
                data["p_change"] = quote.get("p_change", 0.0)
                data["open"] = quote.get("open", quote["last_price"])
                data["high"] = quote.get("high", quote["last_price"])
                data["low"] = quote.get("low", quote["last_price"])
                data["close"] = quote.get("close", quote["last_price"])
                data["volume"] = quote.get("volume", 0)
                data["vwap"] = quote.get("vwap", quote["last_price"])
                data["upper_circuit"] = quote.get("upper_circuit")
                data["lower_circuit"] = quote.get("lower_circuit")
                data["yearly_high"] = quote.get("yearly_high")
                data["yearly_low"] = quote.get("yearly_low")
                data["exchange_timestamp"] = quote.get("timestamp")

            return Response(data)
        except Stock.DoesNotExist:
            return Response({"message": "Not valid id"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StockCandlesAPIView(APIView):
    """
    Returns OHLCV candlestick series from the Exchange.
    """
    def get(self, request, pk=None):
        try:
            stock = Stock.objects.get(id=pk)
            interval = request.query_params.get("interval", "5m")
            count = int(request.query_params.get("count", 60))

            sym = extract_symbol(stock.name)
            candles = ExchangeClient.get_candles(sym, interval=interval, count=count)
            return Response(candles, status=status.HTTP_200_OK)
        except Stock.DoesNotExist:
            return Response({"error": "Stock not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class IndexCandlesAPIView(APIView):
    """
    Returns OHLCV candlestick series for major market indices (NIFTY 50, SENSEX, BANK NIFTY, NASDAQ 100) or any ticker.
    """
    def get(self, request, symbol=None):
        try:
            interval = request.query_params.get("interval", "5m")
            count = int(request.query_params.get("count", 60))
            sym = extract_symbol(symbol)
            candles = ExchangeClient.get_candles(sym, interval=interval, count=count)
            return Response(candles, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



class StockDepthAPIView(APIView):
    """
    Returns real-time Level 2 Order Book (5 Best Bids and Asks) from the Exchange.
    """
    def get(self, request, pk=None):
        try:
            stock = Stock.objects.get(id=pk)
            sym = extract_symbol(stock.name)
            depth = ExchangeClient.get_depth(sym)
            if not depth:
                return Response({"error": "Order book not available"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
            return Response(depth, status=status.HTTP_200_OK)
        except Stock.DoesNotExist:
            return Response({"error": "Stock not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'POST'])
def StockMonthlyAPIView(request, pk=None, format=None):
    try:
        data = Stock.objects.get(id=pk)
        return Response(StockSerializer(data).data)
    except Stock.DoesNotExist:
        return Response({"response": "Not valid id"}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET', 'POST'])
def StockYearlyAPIView(request, pk=None, format=None):
    try:
        data = Stock.objects.get(id=pk)
        return Response(StockSerializer(data).data)
    except Stock.DoesNotExist:
        return Response({"response": "Not valid id"}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET', 'POST'])
def StockWeeklyAPIView(request, pk=None, format=None):
    try:
        data = Stock.objects.get(id=pk)
        return Response(StockSerializer(data).data)
    except Stock.DoesNotExist:
        return Response({"response": "Not valid id"}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
def MarketStatusAPIView(request):
    """Returns exchange trading session status (is_open, session, message)."""
    status_data = ExchangeClient.get_market_status()
    return Response(status_data, status=status.HTTP_200_OK)
