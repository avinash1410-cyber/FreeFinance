from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from account.models import Customer
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from stock.models import Stock
from broker.models import UserBrokerAccount


class NonCustodialEscrowSettlementTestCase(TestCase):
    """
    Automated Test Suite for Non-Custodial Delegated Trading & Escrow Settlement.
    Validates:
    1. Wallet Pre-Condition: Allocation fails if user has insufficient wallet balance.
    2. Segregated Escrow Lock: Funds move from Customer.balance into RelationShip.allocated_capital & available_cash.
    3. Trade-Only Boundary: Trader cannot buy more than available escrow cash pool.
    4. Trade Execution: Cost is deducted from escrow available cash, asset belongs to client.
    5. Sell Re-investment: Proceeds return safely into client's escrow pool.
    6. Profitable Settlement: Automated High-Water Mark profit split (15% to trader, 85% + principal to user).
    7. Loss Settlement: High-Water Mark protects user - 0% fee on loss, 100% remaining funds returned to user.
    """

    def setUp(self):
        self.client = APIClient()

        # Create Investor User & Customer
        self.investor_user = User.objects.create_user(username="investor_bob", password="Password123!")
        self.investor_cust = Customer.objects.create(user=self.investor_user, balance=100000)

        # Create Demat Broker connection for Investor
        self.investor_broker = UserBrokerAccount.objects.create(
            user=self.investor_user,
            broker_name="UPSTOX",
            broker_user_id="BOB123",
            access_token="valid_token_investor",
            is_active=True
        )

        # Create Trader User, Customer & Verified Trader
        self.trader_user = User.objects.create_user(username="trader_alice", password="Password123!")
        self.trader_cust = Customer.objects.create(user=self.trader_user, balance=5000)
        self.trader = Trader.objects.create(
            cust=self.trader_cust,
            Trader=True,
            is_verified=True,
            upstox_ucc="TRADER99",
            performance_fee_pct=15,
            total_earnings=0
        )

        # Create stock for trading
        self.stock = Stock.objects.create(
            name="Tata Motors",
            price=800
        )

    def test_01_insufficient_wallet_balance_rejected(self):
        """Cannot allocate more money than liquid balance in Customer.balance."""
        self.investor_cust.balance = 5000
        self.investor_cust.save()
        self.trader.clients.add(self.investor_cust)

        self.client.force_authenticate(user=self.investor_user)
        res = self.client.post("/relationship/invest/", {"trader_id": self.trader.id, "amount": 20000}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Insufficient liquid wallet balance", res.data["response"])

    def test_02_escrow_capital_allocation(self):
        """Allocating ₹40,000 deducts from Customer.balance and locks into Escrow."""
        self.trader.clients.add(self.investor_cust)

        self.client.force_authenticate(user=self.investor_user)
        res = self.client.post("/relationship/invest/", {"trader_id": self.trader.id, "amount": 40000}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        self.investor_cust.refresh_from_db()
        self.assertEqual(self.investor_cust.balance, 60000)  # 100,000 - 40,000 = 60,000

        rel = RelationShip.objects.get(cust=self.investor_cust, trader=self.trader)
        self.assertEqual(rel.allocated_capital, 40000)
        self.assertEqual(rel.available_cash, 40000)

    def test_03_trader_cannot_exceed_escrow_pool(self):
        """Trader cannot place an order costing more than available escrow cash."""
        self.trader.clients.add(self.investor_cust)
        rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=10000,
            available_cash=10000,
            performance_fee_pct=15
        )

        # Authenticate as Trader Alice
        self.client.force_authenticate(user=self.trader_user)
        # Attempt to buy ₹20,000 of stock when escrow only has ₹10,000
        res = self.client.post(
            f"/trader/client/{self.investor_cust.id}/buy/",
            {"stock_id": self.stock.id, "amount": 20000},
            format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Insufficient Escrow Cash", res.data["response"])

    def test_04_trade_execution_within_escrow(self):
        """Trader executes buy: cash is deducted from escrow, order created under client."""
        self.trader.clients.add(self.investor_cust)
        rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=40000,
            available_cash=40000,
            performance_fee_pct=15
        )

        self.client.force_authenticate(user=self.trader_user)
        # Buy 10 shares of TATAMOTORS at ₹800 = ₹8,000
        res = self.client.post(
            f"/trader/client/{self.investor_cust.id}/buy/",
            {"stock_id": self.stock.id, "amount": 8000},
            format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        rel.refresh_from_db()
        self.assertEqual(rel.available_cash, 32000)  # 40,000 - 8,000
        self.assertEqual(rel.orders.count(), 1)

        order = rel.orders.first()
        self.assertEqual(order.cust, self.investor_cust)
        self.assertEqual(order.buy, self.trader)
        self.assertEqual(order.quantity, 10)
        self.assertEqual(order.amount, 8000)

    def test_05_trade_selling_returns_to_escrow(self):
        """Selling stock credits cash proceeds back to the client's escrow cash pool."""
        self.trader.clients.add(self.investor_cust)
        rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=40000,
            available_cash=32000,
            performance_fee_pct=15
        )
        order = Order.objects.create(
            cust=self.investor_cust,
            buy=self.trader,
            stock=self.stock,
            quantity=10,
            amount=8000,
            orderPrice=800
        )
        rel.orders.add(order)

        # Price rises to ₹1,000 (stock profit!)
        self.stock.price = 1000
        self.stock.save()

        self.client.force_authenticate(user=self.trader_user)
        # Sell 10 shares at ₹1,000 = ₹10,000 proceeds
        res = self.client.post(
            f"/trader/client/{self.investor_cust.id}/sell/",
            {"order_id": order.id, "quantity": 10},
            format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        rel.refresh_from_db()
        self.assertEqual(rel.available_cash, 42000)  # 32,000 + 10,000 = 42,000

    def test_06_profitable_settlement_automated_split(self):
        """
        Settlement with Profit:
        - Initial Allocated: ₹40,000
        - Available Cash: ₹42,000 + Open Holding (5 shares @ ₹1,000 = ₹5,000) = ₹47,000 Total Realized
        - Net Profit: ₹7,000
        - 15% Trader Fee: ₹1,050
        - Investor Return: ₹45,950
        - Investor Initial Balance before settlement was ₹60,000 -> becomes ₹105,950
        """
        self.trader.clients.add(self.investor_cust)
        self.investor_cust.balance = 60000
        self.investor_cust.save()

        rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=40000,
            available_cash=42000,
            performance_fee_pct=15
        )
        self.stock.price = 1000
        self.stock.save()
        order = Order.objects.create(
            cust=self.investor_cust,
            buy=self.trader,
            stock=self.stock,
            quantity=5,
            amount=5000,
            orderPrice=1000
        )
        rel.orders.add(order)

        self.client.force_authenticate(user=self.investor_user)
        res = self.client.post(f"/relationship/settle/{self.trader.id}/", format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        summary = res.data["settlement_summary"]
        self.assertEqual(summary["total_realized_pool"], 47000)  # 42,000 cash + 5,000 liquidated stock
        self.assertEqual(summary["net_pnl"], 7000)
        self.assertEqual(summary["trader_fee_paid"], 1050)
        self.assertEqual(summary["investor_payout"], 45950)

        # Verify investor wallet balance
        self.investor_cust.refresh_from_db()
        self.assertEqual(self.investor_cust.balance, 105950)

        # Verify trader fee credited
        self.trader_cust.refresh_from_db()
        self.assertEqual(self.trader_cust.balance, 5000 + 1050)
        self.trader.refresh_from_db()
        self.assertEqual(self.trader.total_earnings, 1050)

        # Verify trader no longer has investor as active client
        self.assertNotIn(self.investor_cust, self.trader.clients.all())

    def test_07_loss_settlement_high_water_mark_zero_fee(self):
        """
        Settlement with Loss:
        - Initial Allocated: ₹40,000
        - Realized: ₹35,000 (Net loss: -₹5,000)
        - Trader Fee: ₹0 (Zero fee on loss)
        - Full remaining ₹35,000 returns to investor.
        """
        self.trader.clients.add(self.investor_cust)
        self.investor_cust.balance = 60000
        self.investor_cust.save()

        rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=40000,
            available_cash=35000,
            performance_fee_pct=15
        )

        self.client.force_authenticate(user=self.investor_user)
        res = self.client.post(f"/relationship/settle/{self.trader.id}/", format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        summary = res.data["settlement_summary"]
        self.assertEqual(summary["net_pnl"], -5000)
        self.assertEqual(summary["trader_fee_paid"], 0)
        self.assertEqual(summary["investor_payout"], 35000)

        self.investor_cust.refresh_from_db()
        self.assertEqual(self.investor_cust.balance, 95000)  # 60,000 + 35,000 = 95,000

        # Trader receives 0 fee
        self.trader_cust.refresh_from_db()
        self.assertEqual(self.trader_cust.balance, 5000)
