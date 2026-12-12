import uuid

from django.db import models
from django.conf import settings
from ai_generation.models import AIGeneration # Import de AIGeneration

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
        return f"Post #{self.id} par {self.user.email}"


class Publication(models.Model):
    """Une opération de publication (préparation, en attente, publiée) sur une plateforme sociale."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # CHOIX SIMPLIFIÉS : Seulement LinkedIn
    PLATFORM_CHOICES = [
        ("LINKEDIN", "LinkedIn"),
    ]

    # Nouveaux statuts métier
    STATUS_CHOICES = [
        ("DRAFT", "Brouillon"),
        ("READY", "Prêt à planifier"),
        ("SCHEDULED", "Programmé"),
        ("PUBLISHING", "Publication en cours"),
        ("PUBLISHED", "Publié"),
        ("FAILED", "Échec"),
        ("CANCELLED", "Annulé"),
    ]

    post = models.ForeignKey(
        "posts.Post", on_delete=models.CASCADE, related_name="publications"
    )
    # Liaison à la génération IA comme source du contenu
    ai_generation = models.ForeignKey(
        "ai_generation.AIGeneration", on_delete=models.CASCADE, related_name="publications", null=True, blank=True
    )
    platform = models.CharField(max_length=20, choices=PLATFORM_CHOICES)
    
    # Contenu réel envoyé (instantané)
    published_content = models.TextField() 
    
    external_post_id = models.CharField(max_length=255, blank=True, default="")
    
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="DRAFT"
    )
    
    # Champs de suivi métier
    scheduled_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    attempt_count = models.IntegerField(default=0)
    
    # Gestion des erreurs
    error_code = models.CharField(max_length=100, blank=True, null=True)
    error_message = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "posts_publication"
        indexes = [
            models.Index(fields=["post", "platform"]),
            models.Index(fields=["status"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"Publication #{self.id} ({self.platform}) — {self.status}"


class PostAnalytics(models.Model):
    """Relevés statistiques disponibles, relation 1:M avec Publication."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Relation 1:M
    publication = models.ForeignKey(
        "posts.Publication", on_delete=models.CASCADE, related_name="analytics"
    )
    
    # Champs statistiques (NULL si non disponibles)
    impressions = models.PositiveBigIntegerField(null=True, blank=True)
    likes = models.PositiveBigIntegerField(null=True, blank=True)
    comments = models.PositiveBigIntegerField(null=True, blank=True)
    shares = models.PositiveBigIntegerField(null=True, blank=True)
    clicks = models.PositiveBigIntegerField(null=True, blank=True)
    
    # Taux d'engagement en DecimalField
    engagement_rate = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    
    # Métriques brutes et temps de collecte
    raw_metrics = models.JSONField(null=True, blank=True)
    collected_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "posts_postanalytics"
        indexes = [
            models.Index(fields=["publication", "collected_at"]),
        ]

    def __str__(self):
        return f"Analytics Pub #{self.publication_id} — Collecté le {self.collected_at.date()}"