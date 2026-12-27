from unittest.mock import patch
from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from account.models import Customer
from trader.models import Trader
from .models import UserBrokerAccount
from .views import encode_oauth_state, OAUTH_STATE_SIGNER


class BrokerAuthHardeningTestCase(TestCase):
    def setUp(self):
        self.alice = User.objects.create_user(username="alice_real", email="alice@example.com", password="Password123!")
        Customer.objects.create(user=self.alice, phone="1111111111", balance=0)
        UserBrokerAccount.objects.create(
            user=self.alice,
            broker_name="UPSTOX",
            broker_user_id="ALICE_UCC",
            broker_user_name="Alice Real",
            access_token="real_token_alice",
            is_sandbox=False,
            is_active=True,
        )

        self.bob = User.objects.create_user(username="bob_real", email="bob@example.com", password="Password123!")
        Customer.objects.create(user=self.bob, phone="2222222222", balance=0)
        self.client = APIClient()

    def test_unauthenticated_cannot_access_mutating_or_session_endpoints(self):
        self.assertIn(self.client.post("/api/broker/sso/", {"broker_name": "UPSTOX", "ucc": "ALICE_UCC"}, format="json").status_code, (401, 403))
        self.assertIn(self.client.post("/api/broker/sandbox-connect/", {}, format="json").status_code, (401, 403))
        self.assertIn(self.client.get("/api/broker/auth-url/?broker=UPSTOX").status_code, (401, 403))
        self.assertIn(self.client.get("/api/broker/session/").status_code, (401, 403))
        self.assertIn(self.client.get("/api/broker/funds/").status_code, (401, 403))
        self.assertIn(self.client.get("/api/broker/holdings/").status_code, (401, 403))

    def test_unauthenticated_status_does_not_leak_first_user(self):
        status_res = self.client.get("/api/broker/status/")
        self.assertEqual(status_res.status_code, 200)
        self.assertFalse(status_res.data["connected"])
        self.assertEqual(status_res.data["accounts"], [])

        ver_res = self.client.get("/api/broker/verification-status/")
        self.assertEqual(ver_res.status_code, 200)
        self.assertFalse(ver_res.data["is_authenticated"])
        self.assertFalse(ver_res.data["is_demat_verified"])
        self.assertTrue(ver_res.data["view_only"])

    def test_sandbox_connect_scoped_to_user_no_free_cash_or_trader_promo(self):
        self.client.force_authenticate(user=self.bob)
        res = self.client.post("/api/broker/sandbox-connect/", {"broker_name": "UPSTOX"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["account"]["is_sandbox"])

        bob_cust = Customer.objects.get(user=self.bob)
        self.assertEqual(bob_cust.balance, 0)
        self.assertFalse(Trader.objects.filter(cust=bob_cust).exists())
        self.assertEqual(UserBrokerAccount.objects.get(user=self.alice).broker_user_id, "ALICE_UCC")

    def test_oauth_auth_url_includes_signed_state_and_callback_uses_frontend_url(self):
        self.client.force_authenticate(user=self.bob)
        with patch.dict("os.environ", {"UPSTOX_API_KEY": "test_key", "FRONTEND_URL": "https://free-finance-delta.vercel.app"}, clear=False):
            auth_res = self.client.get("/api/broker/auth-url/?broker=UPSTOX")
            self.assertEqual(auth_res.status_code, 200)
            self.assertIn("state=", auth_res.data["auth_url"])

            # Callback with tampered state is rejected
            bad_cb = self.client.get("/api/broker/callback/upstox/?code=12345&state=tampered")
            self.assertEqual(bad_cb.status_code, 302)
            self.assertIn("broker_error=invalid_state", bad_cb["Location"])

            # Callback with valid URL-safe signed state links to Bob (NOT Alice) and redirects to FRONTEND_URL
            valid_state = encode_oauth_state(self.bob.id)
            self.assertNotIn(":", valid_state)
            self.assertNotIn("=", valid_state)
            mock_token = {
                "access_token": "live_bob_token",
                "user_id": "BOB_UCC",
                "user_name": "Bob Real",
                "is_sandbox": False,
            }
            with patch("broker.views.UpstoxBrokerService.exchange_code_for_token", return_value=mock_token):
                ok_cb = self.client.get(f"/api/broker/callback/upstox/?code=goodcode&state={valid_state}")
            self.assertEqual(ok_cb.status_code, 302)
            self.assertTrue(ok_cb["Location"].startswith("https://free-finance-delta.vercel.app/?"))
            self.assertIn("ucc=BOB_UCC", ok_cb["Location"])
            self.assertEqual(UserBrokerAccount.objects.get(user=self.bob).broker_user_id, "BOB_UCC")

            # Also verify URL-encoded legacy colon-delimited state still decodes cleanly
            from urllib.parse import quote
            legacy_encoded = quote(OAUTH_STATE_SIGNER.sign(str(self.bob.id)), safe="")
            with patch("broker.views.UpstoxBrokerService.exchange_code_for_token", return_value=mock_token):
                ok_legacy = self.client.get(f"/api/broker/callback/upstox/?code=goodcode&state={legacy_encoded}")
            self.assertEqual(ok_legacy.status_code, 302)
            self.assertIn("ucc=BOB_UCC", ok_legacy["Location"])
