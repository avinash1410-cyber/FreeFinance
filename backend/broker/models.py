from django.db import models
from django.contrib.auth.models import User


class UserBrokerAccount(models.Model):
    BROKER_CHOICES = [
        ("UPSTOX", "Upstox"),
        ("DHAN", "Dhan"),
        ("ZERODHA", "Zerodha"),
        ("SANDBOX", "Sandbox/Paper Trading"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="broker_accounts")
    broker_name = models.CharField(max_length=50, choices=BROKER_CHOICES, default="UPSTOX")
    broker_user_id = models.CharField(max_length=100, blank=True, null=True, help_text="Broker Client Code / UCC")
    broker_user_name = models.CharField(max_length=150, blank=True, null=True)
    access_token = models.TextField(blank=True, null=True)
    refresh_token = models.TextField(blank=True, null=True)
    token_expiry = models.DateTimeField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_sandbox = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("user", "broker_name")

    def __str__(self):
        return f"{self.user.username} - {self.broker_name} ({self.broker_user_id or 'Unlinked'})"
