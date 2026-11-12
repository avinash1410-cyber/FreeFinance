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
    image=CloudinaryField('image',null=True,blank=True)
    clients=models.ManyToManyField(Customer,related_name='clients')
    
    def __str__(self):
        status_tag = "Verified" if self.is_verified else "Unverified"
        return f"{self.cust} ({status_tag})"