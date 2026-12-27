import os
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import UserRAGSettings, validate_groq_api_key
from .service import RAGService


@api_view(['POST'])
@permission_classes([AllowAny])
def rag_chat_view(request):
    """
    RAG AI Agent chat endpoint:
    POST /rag/chat/
    Body: {"query": "...", "groq_api_key": "..." (optional override)}
    Headers:
      - Optional "Authorization: Bearer <jwt>" (automatically uses saved per-user Groq key)
      - Optional "X-Groq-Api-Key: gsk_..." (per-request override)
    """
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
        err = validate_groq_api_key(override_key)
        if err:
            return Response({"error": err}, status=status.HTTP_400_BAD_REQUEST)

    result = RAGService.answer_query(query=query, user=user, groq_api_key=override_key)
    return Response(result, status=status.HTTP_200_OK)


@api_view(['GET', 'POST', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def rag_settings_view(request):
    """
    Per-user Groq API key configuration endpoint (encrypted at rest in UserRAGSettings):
      GET    /rag/settings/ -> masked status (never returns plaintext key)
      POST   /rag/settings/ -> save/update Groq API key {"groq_api_key": "gsk_...", "groq_model": "..."}
      PUT    /rag/settings/ -> same as POST
      DELETE /rag/settings/ -> remove saved Groq API key
    """
    server_key_configured = bool((os.getenv("GROQ_API_KEY") or "").strip())

    if request.method == 'GET':
        rag_settings = UserRAGSettings.objects.filter(user=request.user).first()
        return Response({
            "has_groq_api_key": bool(rag_settings and rag_settings.has_groq_api_key),
            "groq_key_hint": rag_settings.groq_key_hint if rag_settings else "",
            "groq_model": rag_settings.groq_model if rag_settings else UserRAGSettings.DEFAULT_MODEL,
            "server_key_configured": server_key_configured,
            "updated_at": rag_settings.updated_at if rag_settings else None,
        }, status=status.HTTP_200_OK)

    if request.method == 'DELETE':
        rag_settings = UserRAGSettings.objects.filter(user=request.user).first()
        if rag_settings:
            rag_settings.set_groq_api_key("")
            rag_settings.save()
        return Response({
            "success": True,
            "has_groq_api_key": False,
            "groq_key_hint": "",
            "server_key_configured": server_key_configured,
            "message": "Groq API key removed from your account."
        }, status=status.HTTP_200_OK)

    # POST / PUT
    raw_key = str(request.data.get('groq_api_key') or '').strip()
    validation_error = validate_groq_api_key(raw_key)
    if validation_error:
        return Response({"error": validation_error}, status=status.HTTP_400_BAD_REQUEST)

    rag_settings, _ = UserRAGSettings.objects.get_or_create(user=request.user)
    rag_settings.set_groq_api_key(raw_key)

    requested_model = str(request.data.get('groq_model') or '').strip()
    if requested_model:
        rag_settings.groq_model = requested_model[:100]

    rag_settings.save()

    return Response({
        "success": True,
        "has_groq_api_key": True,
        "groq_key_hint": rag_settings.groq_key_hint,
        "groq_model": rag_settings.groq_model,
        "server_key_configured": server_key_configured,
        "updated_at": rag_settings.updated_at,
        "message": "Groq API key encrypted and saved for your account."
    }, status=status.HTTP_200_OK)
