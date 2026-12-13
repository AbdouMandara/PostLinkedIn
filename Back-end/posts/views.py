from rest_framework.decorators import action
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import ObjectDoesNotExist
from posts.models import Post
from posts.serializers import PostSerializer
from posts.permissions import IsPostOwner
from posts.services import PostService
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.http import Http404

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated, IsPostOwner]

    def get_queryset(self):
        """Chaque utilisateur ne voit que ses propres posts."""
        return Post.objects.filter(user=self.request.user).order_by("-created_at")

    # Permet la création, mais uniquement si authentifié (IsAuthenticated est déjà checké)
    def perform_create(self, serializer):
        # Assure que l'utilisateur créant le post est bien l'utilisateur authentifié
        serializer.save(user=self.request.user)

    # Action personnalisée pour déclencher la génération IA pour un post donné
    @action(detail=True, methods=['post'])
    def generate_ai(self, request, pk=None):
        post = self.get_object()
        try:
            # Appel au nouveau service métier
            linkedin_version, twitter_version = PostService.generate_ai_content(post_id=str(post.id))
            
            return Response({
                "status": "success", 
                "message": "Génération IA terminée. Les deux versions sont prêtes à être copiées manuellement.",
                "versions": {
                    "linkedin": linkedin_version,
                    "twitter": twitter_version
                }
            }, status=status.HTTP_200_OK)
        except ObjectDoesNotExist as e:
            return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Note: PublicationViewSet et AnalyticsViewSet ont été supprimés car le workflow de publication automatique et d'analyse est abandonné.

# Note: PostViewSet et les Permissions restent inchangés pour cette mission
# PublicationStatsViewSet est supprimé car remplacé par AnalyticsViewSet

