from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from .service import RAGService


@api_view(['POST'])
@permission_classes([AllowAny])
def rag_chat_view(request):
    """
    RAG AI Agent chat endpoint:
    POST /rag/chat/
    Body: {"query": "..."}
    Headers: Optional "Authorization: Bearer <jwt>"
    """
    query = request.data.get('query', '').strip()
    if not query:
        return Response({"error": "Query cannot be empty"}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user if request.user and request.user.is_authenticated else None

    result = RAGService.answer_query(query=query, user=user)
    return Response(result, status=status.HTTP_200_OK)
