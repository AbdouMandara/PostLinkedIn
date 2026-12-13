"""Tests de la connexion Google (`POST /api/v1/auth/oauth/google/`)."""

from unittest.mock import patch

from django.conf import settings
from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken

from users.models import User, UserDevice, UserDeviceToken
from users.oauth import (
    GoogleTokenError,
    GoogleUnavailable,
    extract_identity,
)

# DRF fige ses classes et ses quotas de throttle à l'import : impossible de les
# surcharger par settings. Le cache étant Redis (partagé avec le serveur de
# dev), on repart des compteurs avant chaque test qui appelle l'API.
def reset_throttle_counters():
    if hasattr(cache, "delete_pattern"):
        cache.delete_pattern("throttle_*")
    else:
        cache.clear()


IDENTITY = {
    "sub": "google-sub-123",
    "email": "jane.doe@example.com",
    "first_name": "Jane",
    "last_name": "Doe",
}


class GoogleLoginViewTests(TestCase):
    url = reverse("auth-oauth-google")

    def setUp(self):
        reset_throttle_counters()

    def post_google(self, **payload):
        return self.client.post(
            self.url, data=payload, content_type="application/json"
        )

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_login_creates_account_and_device_tokens(self, _extract):
        response = self.post_google(
            id_token="fake-jwt", device_id="device-1", device_name="Chrome"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        body = response.json()
        self.assertEqual(body["user"]["email"], IDENTITY["email"])
        self.assertTrue(body["tokens"]["access"])
        # Le refresh token n'est plus dans le corps : cookie httpOnly uniquement.
        self.assertNotIn("refresh", body["tokens"])
        self.assertEqual(body["device"]["device_id"], "device-1")

        morsel = response.cookies["refresh_token"]
        self.assertTrue(morsel.value)
        self.assertTrue(morsel["httponly"])
        self.assertEqual(morsel["samesite"], "Lax")
        self.assertEqual(morsel["path"], "/api/v1/auth/")
        # `secure` suit DEBUG (False en test runner Django).
        self.assertEqual(bool(morsel["secure"]), not settings.DEBUG)
        refresh = morsel.value

        user = User.objects.get(email=IDENTITY["email"])
        self.assertTrue(user.connected_with_google)
        self.assertEqual(user.first_name, "Jane")
        self.assertEqual(user.last_name, "Doe")
        self.assertFalse(user.has_usable_password())

        device = UserDevice.objects.get(user=user, device_id="device-1")
        self.assertTrue(device.is_active)
        # Le refresh token est bien lié à l'appareil (révocation ciblée).
        jti = RefreshToken(refresh)["jti"]
        self.assertTrue(
            UserDeviceToken.objects.filter(device=device, jti=jti).exists()
        )

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_login_links_existing_account_without_duplicating(self, _extract):
        existing = User.objects.create_user(
            email=IDENTITY["email"],
            username="janedoe",
            password="un-mot-de-passe",
        )

        response = self.post_google(id_token="fake-jwt", device_id="device-1")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.filter(email=IDENTITY["email"]).count(), 1)
        existing.refresh_from_db()
        self.assertTrue(existing.connected_with_google)

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_login_refuses_disabled_account(self, _extract):
        User.objects.create_user(
            email=IDENTITY["email"], username="janedoe", is_active=False
        )

        response = self.post_google(id_token="fake-jwt")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.json())

    @patch("users.views.extract_identity")
    def test_login_reports_invalid_token(self, extract):
        extract.side_effect = GoogleTokenError("Jeton Google invalide.")

        response = self.post_google(id_token="fake-jwt")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.json()["error"], "Jeton Google invalide.")

    @patch("users.views.extract_identity")
    def test_login_reports_google_unavailable(self, extract):
        extract.side_effect = GoogleUnavailable("Google est momentanément injoignable.")

        response = self.post_google(id_token="fake-jwt")

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertIn("error", response.json())

    def test_login_requires_a_google_token(self):
        response = self.post_google(device_id="device-1")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 0)

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_refresh_token_issued_by_google_login_is_usable(self, _extract):
        response = self.post_google(id_token="fake-jwt", device_id="device-1")
        refresh = response.cookies["refresh_token"].value
        # On isole le repli « refresh dans le corps » : sans cookie.
        del self.client.cookies["refresh_token"]

        refreshed = self.client.post(
            reverse("auth-refresh"),
            data={"refresh": refresh, "device_id": "device-1"},
            content_type="application/json",
        )

        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertTrue(refreshed.json()["access"])
        self.assertNotIn("refresh", refreshed.json())
        # Rotation : un nouveau cookie httpOnly remplace l'ancien.
        self.assertTrue(refreshed.cookies["refresh_token"].value)
        self.assertTrue(refreshed.cookies["refresh_token"]["httponly"])

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_refresh_works_from_the_cookie_alone(self, _extract):
        login = self.post_google(id_token="fake-jwt", device_id="device-1")
        # Le client de test conserve les cookies comme le navigateur.
        self.client.cookies["refresh_token"] = login.cookies["refresh_token"].value
        old_jti = RefreshToken(login.cookies["refresh_token"].value)["jti"]

        refreshed = self.client.post(
            reverse("auth-refresh"), data={}, content_type="application/json"
        )

        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertTrue(refreshed.json()["access"])
        self.assertNotIn("refresh", refreshed.json())
        # L'ancien token est bien blacklisté par la rotation.
        self.assertTrue(
            BlacklistedToken.objects.filter(token__jti=old_jti).exists()
        )

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_refresh_rejects_a_missing_token_and_clears_the_cookie(self, _extract):
        self.post_google(id_token="fake-jwt", device_id="device-1")
        del self.client.cookies["refresh_token"]

        refreshed = self.client.post(
            reverse("auth-refresh"), data={}, content_type="application/json"
        )

        self.assertEqual(refreshed.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", refreshed.json())

    @patch("users.views.extract_identity", return_value=IDENTITY)
    def test_login_reuses_the_same_device(self, _extract):
        self.post_google(id_token="fake-jwt", device_id="device-1")
        self.post_google(id_token="fake-jwt", device_id="device-1")

        self.assertEqual(UserDevice.objects.count(), 1)


class LoginViewTests(TestCase):
    """Non-régression : la connexion email/mot de passe partage maintenant
    les mêmes helpers que la connexion Google."""

    url = reverse("auth-login")

    def setUp(self):
        reset_throttle_counters()

    def test_login_returns_user_tokens_and_device(self):
        User.objects.create_user(
            email="jane.doe@example.com",
            username="janedoe",
            password="mot-de-passe-1",
        )

        response = self.client.post(
            self.url,
            data={
                "email": "jane.doe@example.com",
                "password": "mot-de-passe-1",
                "device_id": "device-1",
                "device_name": "Chrome",
                "device_type": "web",
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        body = response.json()
        self.assertEqual(body["user"]["email"], "jane.doe@example.com")
        self.assertTrue(body["tokens"]["access"])
        self.assertNotIn("refresh", body["tokens"])
        self.assertEqual(body["device"]["device_id"], "device-1")
        self.assertTrue(response.cookies["refresh_token"].value)
        self.assertTrue(response.cookies["refresh_token"]["httponly"])

    def test_logout_clears_the_refresh_cookie(self):
        User.objects.create_user(
            email="jane.doe@example.com",
            username="janedoe",
            password="mot-de-passe-1",
        )
        login = self.client.post(
            self.url,
            data={
                "email": "jane.doe@example.com",
                "password": "mot-de-passe-1",
                "device_id": "device-1",
            },
            content_type="application/json",
        )
        access = login.json()["tokens"]["access"]

        logout = self.client.post(
            reverse("auth-logout"),
            HTTP_AUTHORIZATION=f"Bearer {access}",
        )

        self.assertEqual(logout.status_code, status.HTTP_200_OK)
        self.assertEqual(logout.cookies["refresh_token"].value, "")

    def test_login_rejects_bad_credentials(self):
        User.objects.create_user(
            email="jane.doe@example.com",
            username="janedoe",
            password="mot-de-passe-1",
        )

        response = self.client.post(
            self.url,
            data={"email": "jane.doe@example.com", "password": "mauvais"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ExtractIdentityTests(TestCase):
    def test_rejects_missing_token(self):
        with self.assertRaises(GoogleTokenError):
            extract_identity({})

    def test_rejects_malformed_id_token(self):
        with self.assertRaises(GoogleTokenError):
            extract_identity({"id_token": "pas-un-jwt"})

    @patch("users.oauth._decode_id_token")
    def test_rejects_unverified_email(self, decode):
        decode.return_value = {
            "email": "jane.doe@example.com",
            "email_verified": False,
        }
        with self.assertRaises(GoogleTokenError):
            extract_identity({"id_token": "fake-jwt"})

    @patch("users.oauth._decode_id_token")
    def test_rejects_emailless_account(self, decode):
        decode.return_value = {"sub": "123", "email_verified": True}
        with self.assertRaises(GoogleTokenError):
            extract_identity({"id_token": "fake-jwt"})

    @patch("users.oauth._fetch_userinfo")
    @patch("users.oauth._decode_id_token")
    def test_id_token_takes_precedence_over_access_token(self, decode, userinfo):
        decode.return_value = {
            "sub": "123",
            "email": "jane.doe@example.com",
            "email_verified": True,
        }

        identity = extract_identity(
            {"id_token": "fake-jwt", "access_token": "fake-access"}
        )

        self.assertEqual(identity["email"], "jane.doe@example.com")
        userinfo.assert_not_called()
