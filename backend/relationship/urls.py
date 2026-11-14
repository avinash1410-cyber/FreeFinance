from django.urls import path
from .views import *
urlpatterns = [
    path('invest/', invest),
    path('settle/', settle_relationship),
    path('settle/<int:trader_id>/', settle_relationship),
]