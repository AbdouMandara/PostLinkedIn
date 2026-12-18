from django.conf import settings
from django.utils import timezone

import logging

logger = logging.getLogger(__name__)
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken, UntypedToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

from .models import User, UserDevice, UserDeviceToken
from .oauth import GoogleTokenError, GoogleUnavailable, extract_identity
from .serializers import (
    ConnectedSocialAccountSerializer,
    GoogleLoginSerializer,
    UserDeviceSerializer,
    UserLoginSerializer,
    UserRegistrationSerializer,
    UserSerializer,
    get_tokens_for_user,
)
from .permissions import IsDeviceOwner


REFRESH_COOKIE_NAME = "refresh_token"
REFRESH_COOKIE_PATH = "/api/v1/auth/"


def _set_refresh_cookie(response, refresh: str) -> None:
    """Dépose le refresh token en cookie httpOnly.

    Le JS du front ne peut jamais le lire : seule l'API l'utilise pour
    rafraîchir l'access token. `SameSite=Lax` + POST => pas de CSRF.
    """
    response.set_cookie(
        REFRESH_COOKIE_NAME,
        refresh,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        path=REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response) -> None:
    response.delete_cookie(REFRESH_COOKIE_NAME, path=REFRESH_COOKIE_PATH)


def _prepare_device(
    user,
    device_id=None,
    device_name="",
    device_type="other",
    browser="",
):
    """Crée ou met à jour l'appareil de la session (logique commune aux connexions)."""
    if device_id:
        device, _ = UserDevice.objects.update_or_create(
            user=user,
            device_id=device_id,
            defaults={
                "device_name": device_name,
                "device_type": device_type,
                "browser": browser,
                "is_active": True,
            },
        )
    else:
        device = UserDevice.objects.create(
            user=user,
            device_name=device_name or "Appareil sans nom",
            device_type=device_type,
            browser=browser,
            is_active=True,
        )
    return device


def _auth_response(user, device):
    """Réponse unique des connexions : profil, access JWT, appareil.

    Le refresh token part en cookie httpOnly, jamais dans le corps.
    """
    tokens = get_tokens_for_user(user, device)
    response = Response(
        {
            "user": UserSerializer(user).data,
            "tokens": {"access": tokens["access"]},
            "device": UserDeviceSerializer(device).data,
        },
        status=status.HTTP_200_OK,
    )
    _set_refresh_cookie(response, tokens["refresh"])
    return response


def _upsert_google_user(identity: dict) -> User:
    """Relie l'adresse Google à un compte existant, ou crée un nouveau compte."""
    user = User.objects.filter(email=identity["email"]).first()

    if user is None:
        return User.objects.create_user(
            email=identity["email"],
            username=identity["email"],
            first_name=identity["first_name"],
            last_name=identity["last_name"],
            photo_url=identity.get("photo_url", ""),
            connected_with_google=True,
        )

    if not user.is_active:
        raise GoogleTokenError("Compte désactivé.")

    updates = {"connected_with_google": True}
    if not user.first_name and identity["first_name"]:
        updates["first_name"] = identity["first_name"]
    if not user.last_name and identity["last_name"]:
        updates["last_name"] = identity["last_name"]
    if not user.photo_url and identity.get("photo_url"):
        updates["photo_url"] = identity["photo_url"]

    for field, value in updates.items():
        setattr(user, field, value)
    # Ne sauvegarder que s'il y a quelque chose à mettre à jour :
    # save(update_fields=[]) lève une ValueError → 500.
    if updates:
        user.save(update_fields=list(updates))
    return user


def _blacklist_device_tokens(device):
    """Blacklist tous les refresh tokens d'un appareil."""
    for udt in UserDeviceToken.objects.filter(device=device):
        try:
            token = OutstandingToken.objects.get(jti=udt.jti)
            BlacklistedToken.objects.get_or_create(token=token)
        except OutstandingToken.DoesNotExist:
            continue


def _blacklist_user_tokens(user):
    """Blacklist tous les refresh tokens d'un utilisateur."""
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


class RegisterView(APIView):
    """Inscription — création de compte."""

    permission_classes = [AllowAny]
    throttle_scope = "registration"

    @extend_schema(
        request=UserRegistrationSerializer,
        responses={201: UserSerializer},
        tags=["Auth"],
    )
    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Connexion — crée/met à jour l'appareil, retourne une paire JWT."""

    permission_classes = [AllowAny]
    throttle_scope = "login"

    @extend_schema(
        request=UserLoginSerializer,
        responses={200: dict},
        tags=["Auth"],
    )
    def post(self, request):
        serializer = UserLoginSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]

        device_id = serializer.validated_data.get("device_id")
        device_name = serializer.validated_data.get("device_name", "")
        device_type = serializer.validated_data.get("device_type", "other")
        browser = serializer.validated_data.get("browser", "")

        device = _prepare_device(
            user, device_id, device_name, device_type, browser
        )
        return _auth_response(user, device)


class GoogleLoginView(APIView):
    """Connexion via Google — jeton vérifié côté serveur.

    Réponse identique à /auth/login/ : le même refresh token lié à
    l'appareil, donc /auth/refresh/ fonctionne de la même manière.
    """

    permission_classes = [AllowAny]
    throttle_scope = "login"

    @extend_schema(
        request=GoogleLoginSerializer,
        responses={200: dict},
        tags=["Auth"],
    )
    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            identity = extract_identity(data)
            user = _upsert_google_user(identity)
        except GoogleUnavailable as exc:
            return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except GoogleTokenError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:  # ne jamais exposer un 500 brut au client
            logger.exception("Erreur inattendue lors de la connexion Google : %s", exc)
            return Response(
                {"error": "Connexion Google échouée, réessayez plus tard."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        device = _prepare_device(
            user,
            data.get("device_id"),
            data.get("device_name", ""),
            data.get("device_type", "other"),
            data.get("browser", ""),
        )
        return _auth_response(user, device)


class LogoutView(APIView):
    """Déconnexion d'un appareil — blacklist ses tokens, désactive l'appareil."""

    permission_classes = [IsAuthenticated]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Auth"])
    def post(self, request):
        device_id = request.data.get("device_id")

        if device_id:
            try:
                device = UserDevice.objects.get(user=request.user, device_id=device_id)
            except UserDevice.DoesNotExist:
                return Response(
                    {"error": "Appareil introuvable."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            _blacklist_device_tokens(device)
            device.is_active = False
            device.save()
        else:
            # Déconnexion de l'appareil courant : le token validé est dans request.auth
            validated_token = request.auth
            if validated_token is not None:
                jti = str(validated_token["jti"])
                outstanding = OutstandingToken.objects.filter(jti=jti).first()
                if outstanding:
                    BlacklistedToken.objects.get_or_create(token=outstanding)

        response = Response({"detail": "Déconnecté."}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class LogoutAllView(APIView):
    """Déconnexion de tous les appareils de l'utilisateur."""

    permission_classes = [IsAuthenticated]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Auth"])
    def post(self, request):
        _blacklist_user_tokens(request.user)
        UserDevice.objects.filter(user=request.user).update(is_active=False)
        response = Response(
            {"detail": "Déconnecté de tous les appareils."},
            status=status.HTTP_200_OK,
        )
        _clear_refresh_cookie(response)
        return response


class RefreshView(APIView):
    """Rafraîchissement du JWT par appareil — rotation du refresh token."""

    permission_classes = [AllowAny]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Auth"])
    def post(self, request):
        # Cookie httpOnly en priorité ; le corps reste accepté pour les
        # clients API qui détiennent déjà le token.
        refresh_token = request.COOKIES.get(REFRESH_COOKIE_NAME) or (
            request.data.get("refresh")
        )
        device_id = request.data.get("device_id")

        def _reject(message):
            response = Response(
                {"error": message}, status=status.HTTP_401_UNAUTHORIZED
            )
            _clear_refresh_cookie(response)
            return response

        if not refresh_token:
            return Response(
                {"error": "Refresh token requis."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            untyped = UntypedToken(refresh_token)
            jti = str(untyped["jti"])
            user_id = untyped["user_id"]
        except (TokenError, InvalidToken):
            return _reject("Refresh token invalide.")

        if BlacklistedToken.objects.filter(token__jti=jti).exists():
            return _reject("Token révoqué.")

        try:
            udt = UserDeviceToken.objects.get(jti=jti, token_type="refresh")
        except UserDeviceToken.DoesNotExist:
            return _reject("Token non lié à un appareil.")

        device = udt.device
        user = device.user

        # L'appareil doit appartenir au porteur du token et être actif
        if str(user.id) != str(user_id) or not device.is_active:
            return _reject("Appareil invalide ou désactivé.")

        # Rotation : l'ancien refresh token est blacklisté, un nouveau est émis
        outstanding = OutstandingToken.objects.filter(jti=jti).first()
        if outstanding:
            BlacklistedToken.objects.get_or_create(token=outstanding)

        device.last_activity = timezone.now()
        device.save()

        tokens = get_tokens_for_user(user, device)
        response = Response({"access": tokens["access"]})
        _set_refresh_cookie(response, tokens["refresh"])
        return response


class ProfileView(APIView):
    """Profil de l'utilisateur connecté."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: UserSerializer}, tags=["Users"])
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class DeviceListView(APIView):
    """Liste des appareils de l'utilisateur connecté."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: UserDeviceSerializer(many=True)}, tags=["Devices"])
    def get(self, request):
        devices = UserDevice.objects.filter(user=request.user)
        return Response(UserDeviceSerializer(devices, many=True).data)


class DeviceRevokeView(APIView):
    """Révoque un appareil individuel — sans impacter les autres appareils."""

    permission_classes = [IsAuthenticated, IsDeviceOwner]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Devices"])
    def delete(self, request, pk):
        try:
            device = UserDevice.objects.get(pk=pk, user=request.user)
        except UserDevice.DoesNotExist:
            return Response(
                {"error": "Appareil introuvable."},
                status=status.HTTP_404_NOT_FOUND,
            )

        _blacklist_device_tokens(device)
        device.is_active = False
        device.save()

        return Response({"detail": "Appareil révoqué."}, status=status.HTTP_200_OK)


class SocialAccountListView(APIView):
    """Liste des comptes sociaux connectés de l'utilisateur."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: ConnectedSocialAccountSerializer(many=True)},
        tags=["Social"],
    )
    def get(self, request):
        accounts = request.user.social_accounts.all()
        return Response(ConnectedSocialAccountSerializer(accounts, many=True).data)
