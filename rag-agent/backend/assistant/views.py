import re

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .calculations import calculate_from_query
from .serializers import AssistantChatSerializer
from .services import answer_from_documents, formula_answer


class AssistantThrottle(AnonRateThrottle):
    rate = "30/min"


class ChatView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AssistantThrottle]

    def post(self, request):
        if not settings.DEBUG:
            return Response(
                {"detail": "The assistant prototype endpoint is disabled outside local development."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        serializer = AssistantChatSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        query = data["query"]
        calculations = calculate_from_query(query)
        formula_response = formula_answer(query)
        if calculations:
            calculation = calculations[0]
            if calculation.get("result"):
                calculation_text = "{} = {}".format(calculation["formula"], calculation["result"])
                response = {"response": "Calculation: " + calculation_text, "citations": [], "data_status": "calculated", "limitations": calculation["limitations"]}
            else:
                has_both_values = len(re.findall(r"\b(?:price|eps|earnings per share)\b", query, re.I)) >= 2
                message = calculation["limitations"][0] if has_both_values else "To calculate this, provide the share price and EPS. For example: Calculate P/E with price 500 and EPS 25."
                response = {"response": message, "citations": [], "data_status": "calculation_needs_inputs", "limitations": calculation["limitations"]}
        else:
            response = formula_response or answer_from_documents(query, data.get("company_slug") or None)

        return Response({
            "response": response["response"],
            "mode": "quick",
            "company_slug": data.get("company_slug", ""),
            "citations": response["citations"],
            "calculations": calculations,
            "data_status": response["data_status"],
            "limitations": response["limitations"],
        })

