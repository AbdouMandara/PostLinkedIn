from rest_framework import serializers, viewsets
from rest_framework.permissions import IsAuthenticated

from ai_generation.models import AIGeneration
from ai_generation.permissions import IsGenerationOwner
from ai_generation.serializers import AIGenerationSerializer
from posts.models import Post


class AIGenerationViewSet(viewsets.ModelViewSet):
    queryset = AIGeneration.objects.all()
    serializer_class = AIGenerationSerializer
    permission_classes = [IsAuthenticated, IsGenerationOwner]

    def get_queryset(self):
        """Chaque utilisateur ne voit que les générations de ses propres posts."""
        return AIGeneration.objects.filter(
            post__user=self.request.user
        ).order_by("-created_at")

    def perform_create(self, serializer):
        """Lie la génération à un post appartenant à l'utilisateur connecté."""
        post_id = self.request.data.get("post")
        if not post_id:
            raise serializers.ValidationError({"post": "Post ID requis."})
        try:
            post = Post.objects.get(id=post_id, user=self.request.user)
        except Post.DoesNotExist:
            raise serializers.ValidationError(
                {"post": "Post introuvable ou non appartenant à l'utilisateur."}
            )
        serializer.save(post=post)


# Note: La logique de création de Post/AI Génération sera principalement orchestrée par Celery
# suite à l'événement de publication, mais ces endpoints REST permettent la gestion et la consultation.
