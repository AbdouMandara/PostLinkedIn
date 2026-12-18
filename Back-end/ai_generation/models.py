import uuid

from django.db import models


class AIGeneration(models.Model):
    """Historique d'une génération IA — jamais écrasé, toujours conservé."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    STATUS_CHOICES = [
        ("PENDING", "En attente"),
        ("PROCESSING", "En cours"),
        ("SUCCESS", "Succès"),
        ("FAILED", "Échec"),
    ]

    post = models.ForeignKey(
        "posts.Post",
        on_delete=models.CASCADE,
        related_name="ai_generations",
    )
    version_x = models.TextField(blank=True, default="")
    version_linkedin = models.TextField(blank=True, default="")
    model_used = models.CharField(max_length=255, blank=True)
    prompt_version = models.CharField(max_length=100, blank=True)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="PENDING"
    )
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_archived = models.BooleanField(default=False)

    class Meta:
        db_table = "ai_generation_aigeneration"
        indexes = [
            models.Index(fields=["post", "status"]),
            models.Index(fields=["created_at"]),
            models.Index(fields=["is_archived"]),
        ]

    def __str__(self):
        return f"Génération #{self.pk} pour le post #{self.post_id} ({self.status})"
