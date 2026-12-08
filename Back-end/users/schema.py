"""Extension OpenAPI pour l'authentification JWT par cookie.

Sans cette extension, drf-spectacular ignore la classe et ne documente
pas le schéma de sécurité « cookie ».
"""

from drf_spectacular.extensions import OpenApiAuthenticationExtension


class JWTCookieAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "users.authentication.JWTCookieAuthentication"
    name = "jwtCookieAuth"

    def get_security_definition(self, auto_schema):
        return {
            "type": "apiKey",
            "in": "cookie",
            "name": "access-token",
            "description": (
                "Jeton JWT d'accès stocké dans un cookie HttpOnly. "
                "La protection CSRF est obligatoire pour les requêtes authentifiées "
                "par cookie (en-tête X-CSRFToken)."
            ),
        }
