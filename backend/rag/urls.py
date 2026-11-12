from django.urls import path
from .views import rag_chat_view

urlpatterns = [
    path('chat/', rag_chat_view, name='rag_chat'),
]
