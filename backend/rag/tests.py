from django.test import TestCase
from django.contrib.auth.models import User
from account.models import Customer
from trader.models import Trader
from relationship.models import RelationShip
from order.models import Order
from stock.models import Stock
from watchlist.models import Watchlist
from unittest.mock import patch
from rest_framework.test import APIClient
from .service import RAGService
from .profile_dossier import ProfileDossierBuilder
from .models import UserRAGSettings, mask_api_key, resolve_groq_api_key, validate_groq_api_key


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


class UserGroqAPIKeyTestCase(TestCase):
    """Tests for encrypted per-user Groq API key storage, isolation, and RAG integration."""

    def setUp(self):
        self.alice = User.objects.create_user(username="alice_groq", password="Password123!")
        self.bob = User.objects.create_user(username="bob_groq", password="Password123!")
        self.stock_infy = Stock.objects.create(name="Infosys (INFY)", price=1600)
        self.client = APIClient()

    def test_encryption_roundtrip_and_masking(self):
        key = "gsk_test_1234567890abcdefXYZ9"
        settings_obj = UserRAGSettings.objects.create(user=self.alice)
        settings_obj.set_groq_api_key(key)
        settings_obj.save()

        settings_obj.refresh_from_db()
        self.assertTrue(settings_obj.has_groq_api_key)
        self.assertNotIn(key, settings_obj.encrypted_groq_api_key)
        self.assertEqual(settings_obj.get_groq_api_key(), key)
        self.assertEqual(settings_obj.groq_key_hint, mask_api_key(key))
        self.assertEqual(settings_obj.groq_key_hint, "gsk_...XYZ9")

    def test_key_validation(self):
        self.assertIsNotNone(validate_groq_api_key(""))
        self.assertIsNotNone(validate_groq_api_key("sk-notgroqkey1234567890"))
        self.assertIsNotNone(validate_groq_api_key("gsk_short"))
        self.assertIsNotNone(validate_groq_api_key("gsk_has spaces in key 123456"))
        self.assertIsNone(validate_groq_api_key("gsk_valid_key_1234567890abcdef"))

    def test_settings_endpoint_requires_auth_and_never_returns_plaintext(self):
        # Unauthenticated GET is rejected
        unauth_res = self.client.get("/rag/settings/")
        self.assertIn(unauth_res.status_code, (401, 403))

        # Alice saves her key
        alice_key = "gsk_alice_secret_key_9876543210"
        self.client.force_authenticate(user=self.alice)
        save_res = self.client.post("/rag/settings/", {"groq_api_key": alice_key}, format="json")
        self.assertEqual(save_res.status_code, 200)
        self.assertTrue(save_res.data["has_groq_api_key"])
        self.assertEqual(save_res.data["groq_key_hint"], "gsk_...3210")
        self.assertNotIn(alice_key, str(save_res.data))

        # Alice GET returns masked hint only
        get_res = self.client.get("/rag/settings/")
        self.assertEqual(get_res.status_code, 200)
        self.assertTrue(get_res.data["has_groq_api_key"])
        self.assertNotIn(alice_key, str(get_res.data))

        # Bob does NOT see Alice's key
        self.client.force_authenticate(user=self.bob)
        bob_res = self.client.get("/rag/settings/")
        self.assertEqual(bob_res.status_code, 200)
        self.assertFalse(bob_res.data["has_groq_api_key"])

        # Alice deletes her key
        self.client.force_authenticate(user=self.alice)
        del_res = self.client.delete("/rag/settings/")
        self.assertEqual(del_res.status_code, 200)
        self.assertFalse(del_res.data["has_groq_api_key"])

    def test_key_resolution_precedence_and_isolation(self):
        alice_key = "gsk_alice_saved_1234567890abcdef"
        override_key = "gsk_override_000000000000000000"
        s = UserRAGSettings.objects.create(user=self.alice)
        s.set_groq_api_key(alice_key)
        s.save()

        self.assertEqual(resolve_groq_api_key(self.alice), (alice_key, "user"))
        self.assertEqual(resolve_groq_api_key(self.alice, override_key), (override_key, "request"))
        with patch.dict("os.environ", {"GROQ_API_KEY": ""}, clear=False):
            self.assertEqual(resolve_groq_api_key(self.bob), (None, "none"))

    def test_rag_service_uses_authenticated_users_groq_key(self):
        alice_key = "gsk_alice_rag_key_1234567890abcd"
        s = UserRAGSettings.objects.create(user=self.alice)
        s.set_groq_api_key(alice_key)
        s.save()

        with patch("rag.generator.RAGGenerator.call_groq_llm", return_value=("Synthesized via Alice Groq key", None)) as mock_llm:
            res = RAGService.answer_query("Give me an overview of Infosys", user=self.alice)
            self.assertTrue(res["llm_used"])
            self.assertEqual(res["llm_provider"], "groq")
            self.assertEqual(res["key_source"], "user")
            self.assertEqual(res["response"], "Synthesized via Alice Groq key")
            mock_llm.assert_called_once()
            _, kwargs = mock_llm.call_args
            self.assertEqual(kwargs["api_key"], alice_key)

    def test_rag_chat_endpoint_rejects_bad_override_key(self):
        res = self.client.post(
            "/rag/chat/",
            {"query": "Hello market"},
            HTTP_X_GROQ_API_KEY="bad_key",
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("gsk_", res.data["error"])
