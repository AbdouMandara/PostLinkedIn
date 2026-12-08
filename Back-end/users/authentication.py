"""Authentification JWT par cookie — avec contrôle CSRF strict.

SimpleJWT ne fournit pas de classe cookie ; celle-ci lit le jeton dans le
cookie `access-token` et applique la vérification CSRF de Django, afin que
l'authentification par cookie ne contourne jamais la protection CSRF.
"""

from django.conf import settings
from django.middleware.csrf import CsrfViewMiddleware
from rest_framework import exceptions
from rest_framework_simplejwt.authentication import JWTAuthentication


class JWTCookieAuthentication(JWTAuthentication):
    """Lit le JWT d'accès depuis un cookie HttpOnly, CSRF obligatoire."""

    def authenticate(self, request):
        cookie_name = settings.REST_AUTH.get("JWT_AUTH_COOKIE", "access-token")
        raw_token = request.COOKIES.get(cookie_name)

        if not raw_token:
            # Pas de cookie : on laisse les autres classes d'authentification
            # (Authorization header) prendre le relais.
            return None

        # Un cookie porte des requêtes cross-site : CSRF doit être vérifié.
        self.enforce_csrf(request)

        validated_token = self.get_validated_token(raw_token)
        return self.get_user(validated_token), validated_token

    def enforce_csrf(self, request):
        """Vérifie le token CSRF — jamais désactivé."""
        check = CSRFCheck(lambda req: None)
        # pylint: disable=protected-access
        check.process_request(request)
        reason = check.process_view(request, None, (), {})
        if reason:
            raise exceptions.PermissionDenied(f"CSRF Failed: {reason}")


class CSRFCheck(CsrfViewMiddleware):
    """Middleware CSRF adaptée pour une vérification sans réponse HTTP."""

    def _reject(self, request, reason):
        return reason
