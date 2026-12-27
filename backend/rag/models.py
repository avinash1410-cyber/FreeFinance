import base64
import hashlib
import os
from typing import Optional

from Crypto.Cipher import AES
from django.conf import settings
from django.contrib.auth.models import User
from django.db import models


def _derive_encryption_key() -> bytes:
    """Derive a 256-bit AES key from Django SECRET_KEY with domain separation."""
    secret = (settings.SECRET_KEY or "freefinance-default-secret").encode("utf-8")
    return hashlib.sha256(b"freefinance-user-groq-key-v1:" + secret).digest()


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a secret string using AES-256-GCM and return base64(nonce + tag + ciphertext)."""
    if not plaintext:
        return ""
    key = _derive_encryption_key()
    cipher = AES.new(key, AES.MODE_GCM)
    ciphertext, tag = cipher.encrypt_and_digest(plaintext.encode("utf-8"))
    payload = cipher.nonce + tag + ciphertext
    return base64.b64encode(payload).decode("ascii")


def decrypt_secret(encoded: str) -> Optional[str]:
    """Decrypt a base64 AES-256-GCM payload produced by encrypt_secret."""
    if not encoded:
        return None
    try:
        payload = base64.b64decode(encoded.encode("ascii"))
        nonce, tag, ciphertext = payload[:16], payload[16:32], payload[32:]
        key = _derive_encryption_key()
        cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
        return cipher.decrypt_and_verify(ciphertext, tag).decode("utf-8")
    except Exception:
        return None


def mask_api_key(api_key: str) -> str:
    """Return a non-sensitive display hint such as 'gsk_...ab12'."""
    if not api_key:
        return ""
    api_key = api_key.strip()
    if len(api_key) <= 8:
        return "****"
    prefix = api_key[:4]
    suffix = api_key[-4:]
    return f"{prefix}...{suffix}"


def validate_groq_api_key(api_key: str) -> Optional[str]:
    """Return an error message if api_key is invalid, or None if valid."""
    key = (api_key or "").strip()
    if not key:
        return "Groq API key cannot be empty."
    if not key.startswith("gsk_"):
        return "Invalid Groq API key format. Groq keys start with 'gsk_'."
    if len(key) < 20:
        return "Groq API key looks too short."
    if any(ch.isspace() for ch in key):
        return "Groq API key must not contain spaces."
    return None


def resolve_groq_api_key(user=None, override_key: Optional[str] = None):
    """
    Resolve which Groq API key to use for a RAG request.
    Precedence:
      1. Explicit per-request key (header/body)
      2. Authenticated user's saved key in UserRAGSettings
      3. Server-level GROQ_API_KEY env var
    Returns (api_key_or_none, source_label).
    """
    cleaned_override = (override_key or "").strip()
    if cleaned_override:
        return cleaned_override, "request"

    if user and getattr(user, "is_authenticated", False):
        rag_settings = UserRAGSettings.objects.filter(user=user).first()
        if rag_settings:
            saved_key = rag_settings.get_groq_api_key()
            if saved_key:
                return saved_key, "user"

    env_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if env_key:
        return env_key, "server"

    return None, "none"


class UserRAGSettings(models.Model):
    """
    Per-user RAG / LLM configuration storing the user's own Groq API key encrypted at rest.
    Kept separate from Customer so CustomerSerializer never exposes key metadata or ciphertext.
    """
    DEFAULT_MODEL = "llama-3.1-8b-instant"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="rag_settings")
    encrypted_groq_api_key = models.TextField(blank=True, default="")
    groq_key_hint = models.CharField(max_length=32, blank=True, default="")
    groq_model = models.CharField(max_length=100, default=DEFAULT_MODEL)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User RAG Settings"
        verbose_name_plural = "User RAG Settings"

    @property
    def has_groq_api_key(self) -> bool:
        return bool(self.encrypted_groq_api_key)

    def set_groq_api_key(self, plain_key: str):
        key = (plain_key or "").strip()
        if not key:
            self.encrypted_groq_api_key = ""
            self.groq_key_hint = ""
        else:
            self.encrypted_groq_api_key = encrypt_secret(key)
            self.groq_key_hint = mask_api_key(key)

    def get_groq_api_key(self) -> Optional[str]:
        return decrypt_secret(self.encrypted_groq_api_key)

    def __str__(self):
        status = self.groq_key_hint if self.has_groq_api_key else "unset"
        return f"RAG Settings for @{self.user.username} (Groq: {status})"
