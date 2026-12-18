from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from ai_generation.models import AIGeneration
from ai_generation.permissions import IsGenerationOwner
from ai_generation.serializers import AIGenerationSerializer
from posts.models import Post


class AIGenerationViewSet(viewsets.ModelViewSet):
    queryset = AIGeneration.objects.all()
    serializer_class = AIGenerationSerializer
    permission_classes = [IsAuthenticated, IsGenerationOwner]

    def get_queryset(self):
        """Chaque utilisateur ne voit que les générations de ses propres posts.

        Filtre optionnel par archivage via le paramètre de requête ``?archived=1``
        ou ``?archived=0``. Par défaut, toutes les générations sont renvoyées.
        """
        queryset = AIGeneration.objects.filter(
            post__user=self.request.user
        ).order_by("-created_at")

        archived = self.request.query_params.get("archived")
        if archived is not None:
            is_archived = str(archived).lower() in ("1", "true", "yes", "on")
            queryset = queryset.filter(is_archived=is_archived)

        return queryset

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

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        """Archive ou désarchive une génération.

        Le corps de la requête peut contenir ``{"is_archived": true}`` pour
        forcer l'état, sinon l'état est basculé.
        """
        generation = self.get_object()

        is_archived = request.data.get("is_archived")
        if is_archived is None:
            generation.is_archived = not generation.is_archived
        else:
            generation.is_archived = bool(is_archived)

        generation.save(update_fields=["is_archived", "updated_at"])

        serializer = self.get_serializer(generation)
        return Response(serializer.data, status=status.HTTP_200_OK)


# Note: La logique de création de Post/AI Génération sera principalement orchestrée par Celery
# suite à l'événement de publication, mais ces endpoints REST permettent la gestion et la consultation.
