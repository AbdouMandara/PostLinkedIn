from django.utils import timezone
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

from .models import UserDevice, UserDeviceToken
from .serializers import (
    ConnectedSocialAccountSerializer,
    UserDeviceSerializer,
    UserLoginSerializer,
    UserRegistrationSerializer,
    UserSerializer,
    get_tokens_for_user,
)
from .permissions import IsDeviceOwner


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

        tokens = get_tokens_for_user(user, device)

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
                "device": UserDeviceSerializer(device).data,
            }
        )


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

        return Response({"detail": "Déconnecté."}, status=status.HTTP_200_OK)


class LogoutAllView(APIView):
    """Déconnexion de tous les appareils de l'utilisateur."""

    permission_classes = [IsAuthenticated]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Auth"])
    def post(self, request):
        _blacklist_user_tokens(request.user)
        UserDevice.objects.filter(user=request.user).update(is_active=False)
        return Response(
            {"detail": "Déconnecté de tous les appareils."},
            status=status.HTTP_200_OK,
        )


class RefreshView(APIView):
    """Rafraîchissement du JWT par appareil — rotation du refresh token."""

    permission_classes = [AllowAny]
    throttle_scope = "jwt_refresh"

    @extend_schema(request=None, responses={200: dict}, tags=["Auth"])
    def post(self, request):
        refresh_token = request.data.get("refresh")
        device_id = request.data.get("device_id")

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
            return Response(
                {"error": "Refresh token invalide."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if BlacklistedToken.objects.filter(token__jti=jti).exists():
            return Response(
                {"error": "Token révoqué."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            udt = UserDeviceToken.objects.get(jti=jti, token_type="refresh")
        except UserDeviceToken.DoesNotExist:
            return Response(
                {"error": "Token non lié à un appareil."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        device = udt.device
        user = device.user

        # L'appareil doit appartenir au porteur du token et être actif
        if str(user.id) != str(user_id) or not device.is_active:
            return Response(
                {"error": "Appareil invalide ou désactivé."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        # Rotation : l'ancien refresh token est blacklisté, un nouveau est émis
        outstanding = OutstandingToken.objects.filter(jti=jti).first()
        if outstanding:
            BlacklistedToken.objects.get_or_create(token=outstanding)

        device.last_activity = timezone.now()
        device.save()

        tokens = get_tokens_for_user(user, device)
        return Response(tokens)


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
