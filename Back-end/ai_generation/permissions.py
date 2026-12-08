from rest_framework import permissions
from ai_generation.models import AIGeneration
from posts.models import Post

class IsGenerationOwner(permissions.BasePermission):
    """
    Permet l'accès et la modification uniquement si l'utilisateur est le propriétaire du Post
    associé à la génération IA.
    """
    def has_object_permission(self, request, view, obj):
        # Permet la lecture à tous
        if request.method in permissions.SAFE_METHODS:
            return True
        # Nécessite que l'utilisateur soit le propriétaire du Post
        return obj.post.user == request.user