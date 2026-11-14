# Create your models here.
from django.db import models

# Create your models here.
from django.db import models
from django.contrib.auth.models import User
from account.models import Customer
from cloudinary.models import CloudinaryField

class Trader(models.Model):
    cust = models.ForeignKey(Customer, on_delete=models.CASCADE, null=True, blank=True)
    Trader=models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False, help_text="Verified via Upstox Demat Account")
    upstox_ucc = models.CharField(max_length=100, null=True, blank=True, help_text="Linked Upstox UCC Code")
    performance_fee_pct = models.IntegerField(default=15, help_text="Performance fee percentage (e.g. 15%)")
    total_earnings = models.IntegerField(default=0, help_text="Total accumulated performance fees earned")
    image=CloudinaryField('image',null=True,blank=True)
    clients=models.ManyToManyField(Customer,related_name='clients')
    
    def __str__(self):
        status_tag = "Verified" if self.is_verified else "Unverified"
        return f"{self.cust} ({status_tag})"