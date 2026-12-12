from rest_framework.decorators import action
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from posts.models import Post, Publication, PostAnalytics
from posts.serializers import PostSerializer, PublicationSerializer, PostAnalyticsSerializer
from posts.permissions import IsPostOwner
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.http import Http404

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated, IsPostOwner]

    # Permet la création, mais uniquement si authentifié (IsAuthenticated est déjà checké)
    def perform_create(self, serializer):
        # Assure que l'utilisateur créant le post est bien l'utilisateur authentifié
        serializer.save(user=self.request.user)

class PublicationViewSet(viewsets.ModelViewSet):
    serializer_class = PublicationSerializer
    permission_classes = [IsAuthenticated] # Lecture ouverte, mais les actions nécessiteront une vérification de propriété

    def get_queryset(self):
        # Limiter aux publications de l'utilisateur connecté
        return Publication.objects.filter(user=self.request.user)

    # Action personnalisée pour la publication (via API)
    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        publication = self.get_object()
        try:
            # Utilisation du service métier
            updated_pub, external_id = PublicationService.publish_via_linkedin(pk)
            return Response({"status": "success", "external_id": external_id, "message": "Publication en cours de traitement."}, status=status.HTTP_200_OK)
        except ObjectDoesNotExist as e:
            return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            # L'erreur est déjà enregistrée dans la DB par le service
            return Response({"detail": f"Échec de la publication: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # Action personnalisée pour la confirmation manuelle
    @action(detail=True, methods=['post'])
    def confirm_manual_publication(self, request, pk=None):
        publication = self.get_object()
        try:
            updated_pub = PublicationService.confirm_manual_publication(pk)
            return Response({"status": "success", "message": "Publication confirmée manuellement."}, status=status.HTTP_200_OK)
        except ObjectDoesNotExist as e:
            return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    # Action personnalisée pour l'annulation
    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        publication = self.get_object()
        try:
            updated_pub = PublicationService.cancel_publication(pk)
            return Response({"status": "success", "message": "Publication annulée."}, status=status.HTTP_200_OK)
        except ObjectDoesNotExist as e:
            return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class AnalyticsViewSet(viewsets.ReadOnlyModelViewSet):
    """Endpoint pour les statistiques de publication."""
    serializer_class = PostAnalyticsSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # L'ID de publication est passé dans le chemin (pk)
        publication_id = self.kwargs.get('pk')
        try:
            # Récupérer la publication pour s'assurer que l'utilisateur est bien le propriétaire
            publication = Publication.objects.get(id=publication_id, user=self.request.user)
            return publication.analytics.all()
        except ObjectDoesNotExist:
            # Si la publication n'existe pas ou n'appartient pas à l'utilisateur, on retourne un queryset vide
            return PostAnalytics.objects.none()
        except Exception:
            return PostAnalytics.objects.none()

    def get_object(self):
        # Permet de vérifier l'existence de la publication avant de faire le queryset complet
        try:
            return Publication.objects.get(id=self.kwargs['pk'], user=self.request.user)
        except ObjectDoesNotExist:
            raise Http404("Publication non trouvée ou non accessible.")

# Note: PostViewSet et les Permissions restent inchangés pour cette mission
# PublicationStatsViewSet est supprimé car remplacé par AnalyticsViewSet

