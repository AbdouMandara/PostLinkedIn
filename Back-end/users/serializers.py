from django.contrib.auth import authenticate
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import ConnectedSocialAccount, User, UserDevice, UserDeviceToken


class UserSerializer(serializers.ModelSerializer):
    """Représentation publique de l'utilisateur (sans secrets)."""

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "first_name",
            "last_name",
            "connected_with_google",
            "connected_with_x",
            "connected_with_linkedin",
            "photo_url",
            "date_joined",
        ]
        read_only_fields = fields


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Inscription — création de compte avec email + mot de passe."""

    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["email", "username", "password", "password_confirm"]

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Les mots de passe ne correspondent pas."}
            )
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        user = User.objects.create_user(**validated_data)
        return user


class UserLoginSerializer(serializers.Serializer):
    """Connexion — email/mot de passe, retourne JWT + crée l'appareil."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    device_id = serializers.CharField(max_length=255, required=False)
    device_name = serializers.CharField(max_length=255, required=False)
    device_type = serializers.ChoiceField(
        choices=["web", "ios", "android", "other"],
        default="other",
        required=False,
    )
    browser = serializers.CharField(max_length=255, required=False)

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        if email and password:
            user = authenticate(request=self.context.get("request"), username=email, password=password)
            if not user:
                raise serializers.ValidationError(
                    {"email": "Identifiants invalides."}
                )
            if not user.is_active:
                raise serializers.ValidationError(
                    {"email": "Compte désactivé."}
                )
            attrs["user"] = user
        else:
            raise serializers.ValidationError(
                {"email": "Email et mot de passe requis."}
            )
        return attrs


class GoogleLoginSerializer(serializers.Serializer):
    """Connexion Google — jeton Google + métadonnées de l'appareil.

    Le jeton est vérifié côté serveur (signature, audience, émetteur) ; le
    contenu envoyé par le client n'est jamais fait confiance.
    """

    id_token = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    access_token = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    device_id = serializers.CharField(max_length=255, required=False)
    device_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    device_type = serializers.ChoiceField(
        choices=["web", "ios", "android", "other"],
        default="other",
        required=False,
    )
    browser = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def validate(self, attrs):
        if not (attrs.get("id_token") or attrs.get("access_token")):
            raise serializers.ValidationError(
                {"id_token": "Jeton Google requis."}
            )
        return attrs


class UserDeviceSerializer(serializers.ModelSerializer):
    """Sérialiseur des appareils connectés."""

    class Meta:
        model = UserDevice
        fields = [
            "id",
            "device_id",
            "device_name",
            "device_type",
            "browser",
            "last_activity",
            "created_at",
            "is_active",
        ]
        read_only_fields = ["id", "last_activity", "created_at"]


class ConnectedSocialAccountSerializer(serializers.ModelSerializer):
    """Comptes sociaux connectés — tokens jamais exposés."""

    class Meta:
        model = ConnectedSocialAccount
        fields = [
            "id",
            "platform",
            "platform_user_id",
            "username",
            "scopes",
            "capabilities",
            "is_active",
            "connected_at",
            "updated_at",
        ]
        read_only_fields = fields


def get_tokens_for_user(user, device):
    """Génère une paire JWT et lie le refresh token à l'appareil."""

    refresh = RefreshToken.for_user(user)
    access = refresh.access_token

    # Enregistre le jti du refresh token lié à l'appareil
    UserDeviceToken.objects.update_or_create(
        device=device,
        defaults={"jti": str(refresh["jti"]), "token_type": "refresh"},
    )

    return {
        "access": str(access),
        "refresh": str(refresh),
    }
