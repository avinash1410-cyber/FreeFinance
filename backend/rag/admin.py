from django.contrib import admin
from .models import UserRAGSettings


@admin.register(UserRAGSettings)
class UserRAGSettingsAdmin(admin.ModelAdmin):
    list_display = ("user", "groq_key_hint", "groq_model", "updated_at")
    readonly_fields = ("encrypted_groq_api_key", "groq_key_hint", "created_at", "updated_at")
    exclude = ("encrypted_groq_api_key",)
