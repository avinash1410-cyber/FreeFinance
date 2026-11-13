from django.urls import path
from .views import (
    BrokerStatusView,
    BrokerAuthUrlView,
    BrokerCallbackView,
    BrokerHoldingsView,
    BrokerOrderView,
    BrokerSandboxConnectView,
    BrokerDisconnectView,
    BrokerVerificationStatusView,
    BrokerSSOLoginRegisterView,
    BrokerSessionView,
    BrokerFundsView,
)

urlpatterns = [
    path('session/', BrokerSessionView.as_view(), name='broker-session'),
    path('funds/', BrokerFundsView.as_view(), name='broker-funds'),
    path('status/', BrokerStatusView.as_view(), name='broker-status'),
    path('verification-status/', BrokerVerificationStatusView.as_view(), name='broker-verification-status'),
    path('sso/', BrokerSSOLoginRegisterView.as_view(), name='broker-sso'),
    path('auth-url/', BrokerAuthUrlView.as_view(), name='broker-auth-url'),
    path('callback/<str:broker_name>/', BrokerCallbackView.as_view(), name='broker-callback'),
    path('callback/', BrokerCallbackView.as_view(), name='broker-callback-default'),
    path('holdings/', BrokerHoldingsView.as_view(), name='broker-holdings'),
    path('order/', BrokerOrderView.as_view(), name='broker-order'),
    path('sandbox-connect/', BrokerSandboxConnectView.as_view(), name='broker-sandbox-connect'),
    path('disconnect/', BrokerDisconnectView.as_view(), name='broker-disconnect'),
]
