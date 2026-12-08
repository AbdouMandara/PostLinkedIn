"""Configuration Celery pour PostLinkedin.

Le worker est lancé avec :
    celery -A core worker -l info
"""

import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")

app = Celery("core")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()


@app.task(bind=True)
def debug_task(self):
    """Tâche de diagnostic — vérifie que le worker répond."""
    return f"Requête Celery : {self.request.id}"
