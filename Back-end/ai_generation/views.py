from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from ai_generation.models import AIGeneration
from ai_generation.serializers import AIGenerationSerializer
from ai_generation.permissions import IsGenerationOwner
from rest_framework.response import Response
from rest_framework import status

class AIGenerationViewSet(viewsets.ModelViewSet):
    queryset = AIGeneration.objects.all()
    serializer_class = AIGenerationSerializer
    permission_classes = [IsAuthenticated, IsGenerationOwner]

    # Permet la création, mais uniquement si authentifié (IsAuthenticated est déjà checké)
    def perform_create(self, serializer):
        # Assure que l'utilisateur créant la génération est bien l'utilisateur authentifié
        serializer.save(post=self.request.user.posts.first() if self.request.user.posts.exists() else None)
        # NOTE: La logique complète de liaison au Post doit être gérée par le service/celery,
        # mais pour la création REST, nous lions au premier post de l'utilisateur ou rejetons.
        # Idéalement, le Post ID devrait être passé dans le corps de la requête.
        # Nous ajustons ici pour prendre le Post ID de la requête.
        
        # Overriding perform_create to accept post_id from request data
        post_id = self.request.data.get('post')
        if not post_id:
             raise serializers.ValidationError({"post": "Post ID required."})
        try:
            post = Post.objects.get(id=post_id, user=self.request.user)
            serializer.save(post=post)
        except Post.DoesNotExist:
            raise serializers.ValidationError({"post": "Post not found or not owned by user."})
        except Exception:
            # Handle generic save errors
            raise serializers.ValidationError("Could not link AI generation to the specified Post.")

# Note: La logique de création de Post/AI Génération sera principalement orchestrée par Celery
# suite à l'événement de publication, mais ces endpoints REST permettent la gestion et la consultation.
