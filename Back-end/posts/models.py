import uuid

from django.db import models
from django.conf import settings


class Post(models.Model):
    """Texte original d'un utilisateur — jamais remplacé."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posts",
    )
    text = models.TextField()
    url_media = models.URLField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "posts_post"
        indexes = [
            models.Index(fields=["user", "created_at"]),
        ]

    def __str__(self):
        return f"Post #{self.pk} par {self.user.email}"


class Publication(models.Model):
    """Une publication par plateforme — succès X ≠ succès LinkedIn."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    PLATFORM_CHOICES = [
        ("X", "X"),
        ("LINKEDIN", "LinkedIn"),
    ]

    STATUS_CHOICES = [
        ("PENDING", "En attente"),
        ("PROCESSING", "En cours"),
        ("PUBLISHED", "Publié"),
        ("FAILED", "Échec"),
    ]

    post = models.ForeignKey(
        "posts.Post", on_delete=models.CASCADE, related_name="publications"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="publications",
    )
    platform = models.CharField(max_length=20, choices=PLATFORM_CHOICES)
    published_text = models.TextField()
    external_post_id = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="PENDING"
    )
    error_message = models.TextField(blank=True, default="")
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "posts_publication"
        indexes = [
            models.Index(fields=["user", "platform", "status"]),
            models.Index(fields=["post", "platform"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"Publication #{self.pk} ({self.platform}) — {self.status}"


class PublicationStats(models.Model):
    """Statistiques réellement disponibles — jamais de zéro factice."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    AVAILABILITY_CHOICES = [
        ("AVAILABLE", "Disponible"),
        ("UNAVAILABLE", "Indisponible"),
        ("PENDING_APPROVAL", "En attente d'approbation"),
        ("UNKNOWN", "Inconnu"),
    ]

    publication = models.OneToOneField(
        "posts.Publication",
        on_delete=models.CASCADE,
        related_name="stats",
    )
    impressions = models.PositiveBigIntegerField(null=True, blank=True)
    likes = models.PositiveBigIntegerField(null=True, blank=True)
    comments = models.PositiveBigIntegerField(null=True, blank=True)
    shares = models.PositiveBigIntegerField(null=True, blank=True)
    clicks = models.PositiveBigIntegerField(null=True, blank=True)
    raw_metrics = models.JSONField(null=True, blank=True)
    fetched_at = models.DateTimeField(null=True, blank=True)
    availability_status = models.CharField(
        max_length=20, choices=AVAILABILITY_CHOICES, default="UNKNOWN"
    )
    unavailable_reason = models.TextField(blank=True, default="")

    class Meta:
        db_table = "posts_publicationstats"
        indexes = [
            models.Index(fields=["fetched_at"]),
        ]

    def __str__(self):
        return f"Stats publication #{self.publication_id} — {self.availability_status}"
