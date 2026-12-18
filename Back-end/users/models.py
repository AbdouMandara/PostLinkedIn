import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Utilisateur personnalisé — email comme identifiant principal."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    # Flags indiquant quelle identité sociale a servi à la première connexion.
    # Ne vaut pas autorisation de publication (voir ConnectedSocialAccount).
    connected_with_google = models.BooleanField(default=False)
    connected_with_x = models.BooleanField(default=False)
    connected_with_linkedin = models.BooleanField(default=False)
    photo_url = models.URLField(blank=True, default="")

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        db_table = "users_user"


class UserDevice(models.Model):
    """Appareil connecté — session JWT indépendante par appareil."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    DEVICE_TYPE_CHOICES = [
        ("web", "Web"),
        ("ios", "iOS"),
        ("android", "Android"),
        ("other", "Autre"),
    ]

    user = models.ForeignKey(
        "users.User", on_delete=models.CASCADE, related_name="devices"
    )
    device_id = models.CharField(max_length=255, db_index=True)
    device_name = models.CharField(max_length=255, blank=True)
    device_type = models.CharField(
        max_length=20, choices=DEVICE_TYPE_CHOICES, default="other"
    )
    browser = models.CharField(max_length=255, blank=True)
    last_activity = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "users_userdevice"
        unique_together = [("user", "device_id")]
        indexes = [
            models.Index(fields=["user", "is_active"]),
        ]

    def __str__(self):
        return f"{self.device_name or self.device_id} ({self.user.email})"


class ConnectedSocialAccount(models.Model):
    """Compte social connecté par un utilisateur — tokens OAuth chiffrés."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    PLATFORM_CHOICES = [
        ("X", "X"),
        ("LINKEDIN", "LinkedIn"),
    ]

    user = models.ForeignKey(
        "users.User", on_delete=models.CASCADE, related_name="social_accounts"
    )
    platform = models.CharField(max_length=20, choices=PLATFORM_CHOICES)
    platform_user_id = models.CharField(max_length=255, db_index=True)
    username = models.CharField(max_length=255)
    access_token = models.TextField()  # chiffré
    refresh_token = models.TextField(blank=True)  # chiffré, optionnel
    expires_at = models.DateTimeField(null=True, blank=True)
    scopes = models.JSONField(default=list, blank=True)  # scopes réellement accordés
    capabilities = models.JSONField(default=dict, blank=True)  # capacités évaluées
    is_active = models.BooleanField(default=True)
    connected_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "users_connectedsocialaccount"
        unique_together = [("user", "platform", "platform_user_id")]
        indexes = [
            models.Index(fields=["user", "platform", "is_active"]),
            models.Index(fields=["platform", "platform_user_id"]),
        ]

    def __str__(self):
        return f"{self.platform} / {self.username} ({self.user.email})"


class UserDeviceToken(models.Model):
    """Lien entre un appareil et ses refresh tokens (jti) pour révocation ciblée."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    device = models.ForeignKey(
        "users.UserDevice", on_delete=models.CASCADE, related_name="tokens"
    )
    jti = models.CharField(max_length=255, unique=True, db_index=True)
    token_type = models.CharField(max_length=10, default="refresh")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "users_userdevice_token"
        indexes = [
            models.Index(fields=["device", "jti"]),
        ]

    def __str__(self):
        return f"Token {self.jti[:8]}… sur {self.device}"
