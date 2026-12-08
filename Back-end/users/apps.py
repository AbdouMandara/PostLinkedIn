from django.apps import AppConfig


class UsersConfig(AppConfig):
    name = "users"

    def ready(self):
        # Importe l'extension drf-spectacular pour l'authentification par cookie.
        # L'enregistrement se fait automatiquement via __init_subclass__.
        from . import schema  # noqa: F401
