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
        "Telecom & FMCG": Categories.objects.get_or_create(name="Telecom & FMCG")[0],
    }

    # Remove any legacy US stocks
    Stock.objects.filter(name__icontains="AAPL").delete()
    Stock.objects.filter(name__icontains="MSFT").delete()
    Stock.objects.filter(name__icontains="NVDA").delete()
    Stock.objects.filter(name__icontains="TSLA").delete()
    Stock.objects.filter(name__icontains="JPM").delete()

    # 2. Stocks (Indian Bluechips & High Growth NSE Equities)
    stock_specs = [
        {"name": "Reliance Industries (RELIANCE)", "price": 1342, "market_cap": "₹18.15T", "cat": cats["Energy & Conglomerate"]},
        {"name": "Tata Consultancy (TCS)", "price": 2445, "market_cap": "₹8.85T", "cat": cats["Technology"]},
        {"name": "HDFC Bank (HDFCBANK)", "price": 802, "market_cap": "₹12.20T", "cat": cats["Banking & Finance"]},
        {"name": "Infosys (INFY)", "price": 1152, "market_cap": "₹4.78T", "cat": cats["Technology"]},
        {"name": "ICICI Bank (ICICIBANK)", "price": 1579, "market_cap": "₹11.10T", "cat": cats["Banking & Finance"]},
        {"name": "State Bank of India (SBIN)", "price": 1078, "market_cap": "₹9.62T", "cat": cats["Banking & Finance"]},
        {"name": "Bharti Airtel (BHARTIARTL)", "price": 2102, "market_cap": "₹11.95T", "cat": cats["Telecom & FMCG"]},
        {"name": "Larsen & Toubro (LT)", "price": 4172, "market_cap": "₹5.73T", "cat": cats["Energy & Conglomerate"]},
        {"name": "ITC (ITC)", "price": 284, "market_cap": "₹3.55T", "cat": cats["Telecom & FMCG"]},
        {"name": "Adani Enterprises (ADANIENT)", "price": 2727, "market_cap": "₹3.11T", "cat": cats["Energy & Conglomerate"]},
        {"name": "Tata Motors (TATAMOTORS)", "price": 294, "market_cap": "₹1.08T", "cat": cats["Automotive & EV"]},
        {"name": "Eternal Limited (ETERNAL)", "price": 365, "market_cap": "₹3.22T", "cat": cats["Technology"]},
    ]

    for spec in stock_specs:
        st, created = Stock.objects.get_or_create(
            name=spec["name"],
            defaults={
                "price": spec["price"],
                "market_cap": spec["market_cap"],
                "cat": spec["cat"]
            }
        )
        if not created:
            st.price = spec["price"]
            st.market_cap = spec["market_cap"]
            st.cat = spec["cat"]
            st.save()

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
