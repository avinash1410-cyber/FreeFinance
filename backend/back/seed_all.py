import os
import sys
import django

sys.path.insert(0, '/app')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')
django.setup()

from django.contrib.auth.models import User
from category.models import Categories
from stock.models import Stock
from account.models import Customer
from trader.models import Trader
from back.seed_dummy_clients import seed_all_traders

def seed_everything():
    print("Beginning database initialization and seeding...")

    # 1. Categories
    cats = {
        "Technology": Categories.objects.get_or_create(name="Technology")[0],
        "Automotive & EV": Categories.objects.get_or_create(name="Automotive & EV")[0],
        "Banking & Finance": Categories.objects.get_or_create(name="Banking & Finance")[0],
        "Energy & Conglomerate": Categories.objects.get_or_create(name="Energy & Conglomerate")[0],
    }

    # 2. Stocks
    stock_specs = [
        {"name": "Apple Inc. (AAPL)", "price": 185, "market_cap": "2.85T", "cat": cats["Technology"]},
        {"name": "Microsoft Corp. (MSFT)", "price": 420, "market_cap": "3.12T", "cat": cats["Technology"]},
        {"name": "NVIDIA Corp. (NVDA)", "price": 890, "market_cap": "2.20T", "cat": cats["Technology"]},
        {"name": "Tesla Inc. (TSLA)", "price": 175, "market_cap": "558B", "cat": cats["Automotive & EV"]},
        {"name": "JPMorgan Chase (JPM)", "price": 198, "market_cap": "569B", "cat": cats["Banking & Finance"]},
        {"name": "Reliance Industries (RELIANCE)", "price": 2950, "market_cap": "240B", "cat": cats["Energy & Conglomerate"]},
        {"name": "Tata Consultancy (TCS)", "price": 3820, "market_cap": "165B", "cat": cats["Technology"]},
        {"name": "HDFC Bank (HDFCBANK)", "price": 1510, "market_cap": "138B", "cat": cats["Banking & Finance"]},
    ]

    for spec in stock_specs:
        Stock.objects.get_or_create(
            name=spec["name"],
            defaults={
                "price": spec["price"],
                "market_cap": spec["market_cap"],
                "cat": spec["cat"]
            }
        )

    # 3. Initial Pro Traders
    trader_specs = [
        {"username": "alex_quant", "email": "alex@freefinance.com", "phone": "+19876543210", "balance": 150000, "city": "New York, USA"},
        {"username": "sarah_cap", "email": "sarah@freefinance.com", "phone": "+19876543211", "balance": 220000, "city": "London, UK"},
        {"username": "vikram_invest", "email": "vikram@freefinance.com", "phone": "+919876543212", "balance": 95000, "city": "Mumbai, India"},
        {"username": "Rahul Sharma", "email": "rahul.sharma@example.com", "phone": "9876543210", "balance": 75000, "city": "Mumbai, MH"},
    ]

    for t_spec in trader_specs:
        user, _ = User.objects.get_or_create(username=t_spec["username"], defaults={"email": t_spec["email"]})
        user.set_password("password123")
        user.email = t_spec["email"]
        user.save()

        cust, _ = Customer.objects.get_or_create(user=user, defaults={
            "phone": t_spec["phone"],
            "add": t_spec["city"],
            "balance": t_spec["balance"]
        })
        cust.phone = t_spec["phone"]
        cust.add = t_spec["city"]
        cust.balance = t_spec["balance"]
        cust.save()

        Trader.objects.get_or_create(cust=cust, defaults={
            "Trader": True,
            "is_verified": True,
            "upstox_ucc": f"UCC_UPSTOX_{t_spec['username'].upper()}"
        })

    # 4. Dummy Clients & Relationships
    seed_all_traders()
    print("Database seeding completed successfully.")

if __name__ == '__main__':
    seed_everything()
