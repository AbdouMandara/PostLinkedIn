"""Projet Django PostLinkedin — charge l'application Celery au démarrage."""

from .celery import app as celery_app

__all__ = ("celery_app",)
