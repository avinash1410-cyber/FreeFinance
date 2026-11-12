import os
import sys
import django

sys.path.insert(0, '/app')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')
django.setup()

from django.contrib.auth.models import User
from account.models import Customer
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from stock.models import Stock

def ensure_dummy_clients_for_trader(trader):
    stocks = {s.name.split(' ')[0]: s for s in Stock.objects.all()}
    if not stocks:
        print("No stocks available to create orders.")
        return

    dummy_specs = [
        {
            "username": "Ananya Singhal",
            "email": "ananya.singhal@example.com",
            "phone": "9820112345",
            "city": "Mumbai, MH",
            "balance": 14500,
            "invested": 180000,
            "orders": [
                {"stock_key": "Reliance", "quantity": 25, "orderPrice": 2720, "sell": False},
                {"stock_key": "Tata", "quantity": 15, "orderPrice": 3500, "sell": False},
                {"stock_key": "HDFC", "quantity": 30, "orderPrice": 1420, "sell": False},
                {"stock_key": "Apple", "quantity": 20, "orderPrice": 170, "sell": False},
            ]
        },
        {
            "username": "Vikram Patel",
            "email": "vikram.patel@example.com",
            "phone": "9712345678",
            "city": "Ahmedabad, GJ",
            "balance": 38000,
            "invested": 135000,
            "orders": [
                {"stock_key": "NVIDIA", "quantity": 80, "orderPrice": 760, "sell": False},
                {"stock_key": "Microsoft", "quantity": 50, "orderPrice": 385, "sell": False},
                {"stock_key": "Apple", "quantity": 100, "orderPrice": 168, "sell": False},
                {"stock_key": "Tesla", "quantity": 40, "orderPrice": 160, "sell": False},
            ]
        },
        {
            "username": "Rohan Mehta",
            "email": "rohan.mehta@example.com",
            "phone": "9833487654",
            "city": "Bengaluru, KA",
            "balance": 26500,
            "invested": 100000,
            "orders": [
                {"stock_key": "Tesla", "quantity": 45, "orderPrice": 158, "sell": False},
                {"stock_key": "Reliance", "quantity": 12, "orderPrice": 2810, "sell": False},
                {"stock_key": "JPMorgan", "quantity": 30, "orderPrice": 182, "sell": False},
                {"stock_key": "HDFC", "quantity": 25, "orderPrice": 1440, "sell": False},
            ]
        }
    ]

    for spec in dummy_specs:
        user, _ = User.objects.get_or_create(username=spec["username"], defaults={"email": spec["email"]})
        if not user.email:
            user.email = spec["email"]
            user.save()

        cust, _ = Customer.objects.get_or_create(user=user, defaults={
            "phone": spec["phone"],
            "add": spec["city"],
            "balance": spec["balance"]
        })
        cust.phone = spec["phone"]
        cust.add = spec["city"]
        cust.balance = spec["balance"]
        cust.save()

        # Add to trader's clients list
        trader.clients.add(cust)

        # Get or create relationship
        rel, _ = RelationShip.objects.get_or_create(trader=trader, cust=cust, defaults={
            "invested": spec["invested"],
            "Turnout": spec["invested"]
        })
        rel.invested = spec["invested"]

        # Create orders for this relationship
        created_orders = []
        for o_spec in spec["orders"]:
            stock_obj = None
            for key, st in stocks.items():
                if key.lower() in o_spec["stock_key"].lower() or o_spec["stock_key"].lower() in key.lower():
                    stock_obj = st
                    break
            if not stock_obj:
                stock_obj = list(stocks.values())[0]

            order, _ = Order.objects.get_or_create(
                cust=cust,
                stock=stock_obj,
                buy=trader,
                defaults={
                    "quantity": o_spec["quantity"],
                    "orderPrice": o_spec["orderPrice"],
                    "amount": o_spec["quantity"] * o_spec["orderPrice"],
                    "sell": o_spec["sell"]
                }
            )
            created_orders.append(order)
            rel.orders.add(order)

        # Calculate total current turnout
        total_turnout = cust.balance
        for o in rel.orders.all():
            current_st_price = o.stock.price if o.stock else (o.orderPrice or 100)
            total_turnout += int(current_st_price * (o.quantity or 1))
        rel.Turnout = int(total_turnout)
        rel.save()

    trader.save()
    print(f"Successfully ensured dummy clients for Trader: {trader.cust.user.username if trader.cust and trader.cust.user else trader.id}")

def seed_all_traders():
    traders = Trader.objects.all()
    print(f"Seeding dummy clients for {traders.count()} traders...")
    for t in traders:
        ensure_dummy_clients_for_trader(t)
    print("Done seeding dummy clients.")

if __name__ == '__main__':
    seed_all_traders()
