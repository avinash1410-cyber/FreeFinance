from django.db import models
from django.contrib.auth.models import User

class Customer(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    phone=models.CharField(max_length=25,blank=True,null=True)
    add=models.CharField(max_length=200,null=True,blank=True)
    balance=models.IntegerField(blank=True,null=True,default='0')

    def __str__(self):
        return str(self.user)
    @property
    def name(self):
        return self.__str__()


class UserProfileDossier(models.Model):
    """
    Persistent PostgreSQL JSONB Document Store for User & Trader Profiles.
    Contains complete, NoSQL-ready snapshot of:
    - Wallet balances & Net worth
    - Watchlists & Favorite equities
    - Direct and delegated stock holdings
    - Hired traders, escrow cash pools, and profit splits
    - Trader desk KPIs, total AUM, client roster, and best client analytics
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile_dossier")
    user_type = models.CharField(max_length=30, default="INVESTOR", db_index=True)
    dossier_data = models.JSONField(default=dict, help_text="Binary JSONB profile dossier document")
    version = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Profile Dossier"
        verbose_name_plural = "User Profile Dossiers"

    def __str__(self):
        return f"Dossier [{self.user_type}] for @{self.user.username}"
