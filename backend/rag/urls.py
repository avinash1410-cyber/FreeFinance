from django.urls import path
from .views import rag_chat_view, rag_settings_view

urlpatterns = [
    path('chat/', rag_chat_view, name='rag_chat'),
    path('settings/', rag_settings_view, name='rag_settings'),
]
