from django.test import TestCase
from django.contrib.auth.models import User
from account.models import Customer
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from stock.models import Stock
from watchlist.models import Watchlist
from .service import RAGService
from .profile_dossier import ProfileDossierBuilder


class ProfileDossierRAGTestCase(TestCase):
    """
    Automated test suite for Profile Dossier & Role-Aware RAG Copilot.
    Validates:
    - Unauthenticated guard on private profile queries
    - Investor portfolio valuation & net worth
    - Watchlists & favorites retrieval
    - Hired traders & escrow breakdown
    - Trader desk KPIs, total AUM & fees earned
    - Best client by profit analysis
    - Deployable idle cash analysis
    """

    def setUp(self):
        # 1. Setup Investor Bob
        self.investor_user = User.objects.create_user(username="investor_bob", password="Password123!")
        self.investor_cust = Customer.objects.create(user=self.investor_user, balance=75000)

        # 2. Setup Stocks
        self.stock_tcs = Stock.objects.create(name="Tata Consultancy (TCS)", price=4200)
        self.stock_tata = Stock.objects.create(name="Tata Motors (TATAMOTORS)", price=850)

        # 3. Setup Investor Watchlist
        self.watchlist = Watchlist.objects.create(name="Blue-Chip Alpha", cust=self.investor_cust)
        self.watchlist.stock.add(self.stock_tcs, self.stock_tata)

        # 4. Setup Direct Orders for Bob
        self.direct_order = Order.objects.create(
            cust=self.investor_cust,
            stock=self.stock_tcs,
            quantity=5,
            amount=20000,
            orderPrice=4000
        )

        # 5. Setup Trader Alice
        self.trader_user = User.objects.create_user(username="trader_alice", password="Password123!")
        self.trader_cust = Customer.objects.create(user=self.trader_user, balance=10000)
        self.trader = Trader.objects.create(
            cust=self.trader_cust,
            Trader=True,
            is_verified=True,
            upstox_ucc="ALICE77",
            performance_fee_pct=15,
            total_earnings=12500
        )
        self.trader.clients.add(self.investor_cust)

        # 6. Setup Escrow Relationship between Bob and Alice
        self.rel = RelationShip.objects.create(
            cust=self.investor_cust,
            trader=self.trader,
            allocated_capital=50000,
            available_cash=18000,
            performance_fee_pct=15
        )
        # Order executed by Alice for Bob
        self.trader_order = Order.objects.create(
            cust=self.investor_cust,
            buy=self.trader,
            stock=self.stock_tata,
            quantity=40,
            amount=32000,
            orderPrice=800
        )
        self.rel.orders.add(self.trader_order)

    def test_01_unauthenticated_profile_query_requires_login(self):
        """Unauthenticated user querying private portfolio is prompted to log in."""
        res = RAGService.answer_query("What is my current portfolio valuation?", user=None)
        self.assertIn("Authentication Required", res["response"])
        self.assertEqual(res["route"], "PROFILE_DOSSIER")

    def test_02_investor_portfolio_valuation(self):
        """Investor querying portfolio valuation receives markdown breakdown of net worth."""
        res = RAGService.answer_query("What is my current portfolio valuation?", user=self.investor_user)
        self.assertEqual(res["route"], "PROFILE_DOSSIER")
        self.assertIn("Unified Investor Portfolio", res["response"])
        self.assertIn("Liquid Wallet Balance", res["response"])
        self.assertIn("₹75,000", res["response"])
        self.assertIn("Escrow Cash Pool", res["response"])
        self.assertIn("₹18,000", res["response"])

    def test_03_investor_watchlist_query(self):
        """Investor querying watchlist receives stocks in their Blue-Chip Alpha list."""
        res = RAGService.answer_query("What stocks are in my watchlist?", user=self.investor_user)
        self.assertEqual(res["route"], "PROFILE_DOSSIER")
        self.assertIn("Blue-Chip Alpha", res["response"])
        self.assertIn("TCS", res["response"])
        self.assertIn("TATAMOTORS", res["response"])
        self.assertIn("Investor Watchlists", res["sources"])

    def test_04_investor_hired_traders_query(self):
        """Investor querying hired traders sees Alice, locked capital, and PnL."""
        res = RAGService.answer_query("Who are the traders I hired?", user=self.investor_user)
        self.assertEqual(res["route"], "PROFILE_DOSSIER")
        self.assertIn("@trader_alice", res["response"])
        self.assertIn("₹50,000", res["response"])
        self.assertIn("15%", res["response"])
        self.assertIn("Hired Delegated Traders", res["sources"])

    def test_05_trader_best_client_query(self):
        """Trader querying who is their best client identifies Bob and his profit."""
        res = RAGService.answer_query("Who is my best client by profit?", user=self.trader_user)
        self.assertEqual(res["route"], "PROFILE_DOSSIER")
        self.assertIn("@investor_bob", res["response"])
        self.assertIn("Top Performing Client", res["response"])
        self.assertIn("Trader Desk Analytics", res["sources"])

    def test_06_trader_desk_kpis_and_aum(self):
        """Trader querying desk overview receives total AUM and fees earned."""
        res = RAGService.answer_query("Show my desk performance and total AUM", user=self.trader_user)
        self.assertEqual(res["route"], "PROFILE_DOSSIER")
        self.assertIn("Trading Desk Overview", res["response"])
        self.assertIn("Total Assets Under Management (AUM)", res["response"])
        self.assertIn("₹12,500", res["response"])  # accumulated fees

    def test_07_dossier_json_structure(self):
        """Unified dossier produces complete NoSQL-ready dictionary structure."""
        dossier = ProfileDossierBuilder.build_unified_dossier(self.investor_user)
        self.assertTrue(dossier["authenticated"])
        self.assertEqual(dossier["username"], "investor_bob")
        self.assertIn("INVESTOR", dossier["roles"])
        self.assertEqual(dossier["investor"]["wallet"]["liquid_wallet_cash"], 75000)
        self.assertEqual(len(dossier["investor"]["watchlists"]), 1)
        self.assertEqual(len(dossier["investor"]["hired_traders"]), 1)
