from rest_framework import permissions


class IsOwner(permissions.BasePermission):
    """L'utilisateur ne peut accéder qu'à ses propres objets."""

    def has_object_permission(self, request, view, obj):
        # Champs possibles selon le modèle : user, user_id, ou l'objet est l'utilisateur lui-même
        user_field = getattr(obj, "user", None)
        if user_field is not None:
            return user_field == request.user
        if hasattr(obj, "pk") and obj.__class__.__name__ == "User":
            return obj == request.user
        return False

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated


class IsDeviceOwner(permissions.BasePermission):
    """L'utilisateur ne peut gérer que ses propres appareils."""

    def has_object_permission(self, request, view, obj):
        return obj.user == request.user


class IsSocialAccountOwner(permissions.BasePermission):
    """L'utilisateur ne peut gérer que ses propres comptes sociaux."""

    def has_object_permission(self, request, view, obj):
        return obj.user == request.user
