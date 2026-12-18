"""Vérification des jetons Google (OpenID Connect) côté serveur.

Le frontend obtient un jeton auprès de Google ; c'est le backend qui en
vérifie la signature, l'audience et l'émetteur, puis qui en extrait
l'identité. Aucune confiance n'est faite au contenu envoyé par le client.
"""

import logging
import os

import requests
from allauth.socialaccount.internal import jwtkit
from allauth.socialaccount.providers.oauth2.client import OAuth2Error

logger = logging.getLogger(__name__)

GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v1/certs"
GOOGLE_ISSUER = "https://accounts.google.com"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"
REQUEST_TIMEOUT = 5  # secondes


class GoogleTokenError(Exception):
    """Jeton refusé : invalide, expiré, non vérifié ou incomplet → HTTP 400."""


class GoogleUnavailable(Exception):
    """Google n'est pas joignable → HTTP 503."""


def _client_id() -> str:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    if not client_id:
        raise GoogleTokenError("Connexion Google non configurée.")
    return client_id


def _decode_id_token(id_token: str) -> dict:
    """Décode et vérifie un id_token Google (signature, aud, iss, exp)."""
    try:
        return jwtkit.verify_and_decode(
            credential=id_token,
            keys_url=GOOGLE_CERTS_URL,
            issuer=GOOGLE_ISSUER,
            audience=_client_id(),
            lookup_kid=jwtkit.lookup_kid_pem_x509_certificate,
            verify_signature=True,
        )
    except OAuth2Error as exc:
        logger.info("id_token Google refusé : %s", exc)
        raise GoogleTokenError("Jeton Google invalide.") from exc
    except requests.RequestException as exc:
        logger.warning("Clés de signature Google injoignables : %s", exc)
        raise GoogleUnavailable(
            "Google est momentanément injoignable."
        ) from exc
    except Exception as exc:  # jeton malformé, JSON illisible, ...
        logger.info("id_token Google inexploitable : %s", exc)
        raise GoogleTokenError("Jeton Google invalide.") from exc


def _fetch_userinfo(access_token: str) -> dict:
    """Interroge Google avec l'access_token pour obtenir l'identité."""
    try:
        response = requests.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException as exc:
        logger.warning("UserInfo Google injoignable : %s", exc)
        raise GoogleUnavailable(
            "Google est momentanément injoignable."
        ) from exc

    if not response.ok:
        logger.info("UserInfo Google refusé (HTTP %s)", response.status_code)
        raise GoogleTokenError("Jeton Google invalide.")

    try:
        return response.json()
    except ValueError as exc:
        logger.info("UserInfo Google illisible : %s", exc)
        raise GoogleTokenError("Jeton Google invalide.") from exc


def extract_identity(payload: dict) -> dict:
    """Valide le jeton fourni et renvoie l'identité normalisée de Google.

    Accepte `id_token` (vérifié cryptographiquement, voie privilégiée) ou,
    à défaut, `access_token` (identité obtenue auprès de Google).
    """
    id_token = (payload.get("id_token") or "").strip()
    access_token = (payload.get("access_token") or "").strip()

    if id_token:
        claims = _decode_id_token(id_token)
    elif access_token:
        claims = _fetch_userinfo(access_token)
    else:
        raise GoogleTokenError("Jeton Google requis.")

    email = (claims.get("email") or "").strip().lower()
    if not email:
        raise GoogleTokenError("Le compte Google ne fournit pas d'adresse email.")
    if claims.get("email_verified") is not True:
        raise GoogleTokenError("L'adresse email Google n'est pas vérifiée.")

    return {
        "sub": str(claims.get("sub") or ""),
        "email": email,
        "first_name": (claims.get("given_name") or "").strip(),
        "last_name": (claims.get("family_name") or "").strip(),
        "photo_url": (claims.get("picture") or "").strip(),
    }
