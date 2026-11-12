from django.urls import include, path

urlpatterns = [path("api/assistant/", include("assistant.urls"))]
