from django.urls import path
from . import views

urlpatterns = [
    # Authentification
    path("auth/register/", views.RegisterView.as_view(), name="auth-register"),
    path("auth/login/", views.LoginView.as_view(), name="auth-login"),
    path("auth/oauth/google/", views.GoogleLoginView.as_view(), name="auth-oauth-google"),
    path("auth/logout/", views.LogoutView.as_view(), name="auth-logout"),
    path("auth/logout-all/", views.LogoutAllView.as_view(), name="auth-logout-all"),
    path("auth/refresh/", views.RefreshView.as_view(), name="auth-refresh"),

    # Profil
    path("profile/", views.ProfileView.as_view(), name="profile"),

    # Appareils
    path("devices/", views.DeviceListView.as_view(), name="device-list"),
    path("devices/<uuid:pk>/", views.DeviceRevokeView.as_view(), name="device-revoke"),

    # Comptes sociaux
    path("social-accounts/", views.SocialAccountListView.as_view(), name="social-account-list"),
]
