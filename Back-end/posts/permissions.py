from rest_framework import permissions
from posts.models import Post

class IsPostOwner(permissions.BasePermission):
    """
    Permet l'accès et la modification uniquement si l'utilisateur est le propriétaire du Post.
    """
    def has_object_permission(self, request, view, obj):
        # Permet la lecture à tous
        if request.method in permissions.SAFE_METHODS:
            return True
        # Nécessite que l'utilisateur soit le propriétaire
        return obj.user == request.user