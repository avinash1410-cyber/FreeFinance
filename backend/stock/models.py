from django.db import models
from trader.models import Trader
from account.models import Customer
from category.models import Categories
from cloudinary.models import CloudinaryField

from design.models import Design



class Stock(models.Model):
    name = models.CharField(max_length=60)
    price = models.IntegerField(default=0)
    cust=models.ManyToManyField(Customer, null=True,blank=True)
    cat=models.ForeignKey(Categories, on_delete=models.SET_NULL, null=True,blank=True)
    image=CloudinaryField('image',null=True,blank=True)
    market_cap=models.CharField(max_length=10,null=True,blank=True)

    @property
    def get_all_products(self):
        return Stock.objects.all()
    @property
    def disc_price(self):
        return self.price*self.category.disc

    def __str__(self):
        return self.name


class StockFinancialStatement(models.Model):
    """
    Screener-style structured financial statements (Quarterly and Annual).
    Stores standardized P&L, Balance Sheet, and core financial ratios.
    """
    PERIOD_CHOICES = (
        ('QUARTERLY', 'Quarterly'),
        ('ANNUAL', 'Annual'),
    )

    stock = models.ForeignKey(Stock, on_delete=models.CASCADE, related_name='financial_statements')
    period_type = models.CharField(max_length=15, choices=PERIOD_CHOICES, default='QUARTERLY')
    period = models.CharField(max_length=20)  # e.g. "Jun 2024", "Sep 2024", "Dec 2024", "Mar 2025"
    period_date = models.DateField(null=True, blank=True)

    # Standardized P&L Columns (Figures in ₹ Crores)
    sales = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    expenses = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    operating_profit = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    opm_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0.0)
    other_income = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    interest = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    depreciation = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    profit_before_tax = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    tax_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0.0)
    net_profit = models.DecimalField(max_digits=15, decimal_places=2, default=0.0)
    eps = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)

    # Screener Balance Sheet & Capital Ratios
    borrowings = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    reserves = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    roce_percent = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    roe_percent = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)

    class Meta:
        ordering = ['-period_date', '-id']
        unique_together = ('stock', 'period_type', 'period')

    def __str__(self):
        return f"{self.stock.name} - {self.period} ({self.period_type})"
