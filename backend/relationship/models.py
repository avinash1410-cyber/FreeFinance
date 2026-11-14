from django.db import models
from order.models import Order
from account.models import Customer
from trader.models import Trader

# Create your models here.
class RelationShip(models.Model):
    trader=models.ForeignKey(Trader,null=True,blank=True,on_delete=models.CASCADE)
    cust=models.ForeignKey(Customer,null=True,blank=True,on_delete=models.CASCADE)
    invested=models.IntegerField(null=True,blank=True, help_text="Current liquid escrow cash available")
    Turnout=models.IntegerField(null=True,blank=True)
    orders=models.ManyToManyField(Order,blank=True)

    # Non-custodial escrow & automated settlement fields
    allocated_capital=models.IntegerField(default=0, help_text="Total principal capital allocated by investor")
    available_cash=models.IntegerField(default=0, help_text="Liquid uninvested escrow cash available for trading")
    performance_fee_pct=models.IntegerField(default=15, help_text="Agreed performance fee percentage for this relationship")
    is_settled=models.BooleanField(default=False, help_text="Whether this relationship has been liquidated and settled")
    settlement_pnl=models.IntegerField(default=0, help_text="Realized PnL upon settlement")
    settlement_fee_paid=models.IntegerField(default=0, help_text="Fee paid to trader upon settlement")
    settled_at=models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.cust} -> {self.trader} (Allocated: ₹{self.allocated_capital})"
