from django.urls import path
from stock.views import (
    Home,
    StockAPIView,
    StockSearchAPIView,
    StockCandlesAPIView,
    StockDepthAPIView,
    StockMonthlyAPIView,
    StockWeeklyAPIView,
    StockYearlyAPIView,
    IndexCandlesAPIView,
    MarketStatusAPIView,
)

urlpatterns = [
    path('', Home.as_view(), name='home'),
    path('status/', MarketStatusAPIView, name='market_status'),
    path('weekly/', Home.as_view(), name='home_weekly'),
    path('monthly/', Home.as_view(), name='home_monthly'),
    path('yearly/', Home.as_view(), name='home_yearly'),    
    path('index/<str:symbol>/candles/', IndexCandlesAPIView.as_view(), name='index_candles'),
    path('<int:pk>/', StockAPIView.as_view(), name='stock_detail'),
    path('<int:pk>/candles/', StockCandlesAPIView.as_view(), name='stock_candles'),
    path('<int:pk>/depth/', StockDepthAPIView.as_view(), name='stock_depth'),
    path('search/<str:query>/', StockSearchAPIView.as_view(), name='stock_search'),
]