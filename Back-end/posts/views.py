from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from posts.models import Post, Publication, PublicationStats
from posts.serializers import PostSerializer, PublicationSerializer, PublicationStatsSerializer
from posts.permissions import IsPostOwner
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated, IsPostOwner]

    # Permet la création, mais uniquement si authentifié (IsAuthenticated est déjà checké)
    def perform_create(self, serializer):
        # Assure que l'utilisateur créant le post est bien l'utilisateur authentifié
        serializer.save(user=self.request.user)

class PublicationViewSet(viewsets.ReadOnlyModelViewSet):
    # Les publications sont consultables si l'utilisateur est authentifié et est le propriétaire du post
    serializer_class = PublicationSerializer
    permission_classes = [IsAuthenticated] # Plus permissif pour la lecture
    
    def get_queryset(self):
        # Limiter aux publications de l'utilisateur connecté
        return Publication.objects.filter(user=self.request.user)

class PublicationStatsViewSet(viewsets.ReadOnlyModelViewSet):
    # Les stats sont consultables si l'utilisateur est authentifié et est le propriétaire du post
    serializer_class = PublicationStatsSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Limiter aux stats de l'utilisateur connecté
        return PublicationStats.objects.filter(user__id=self.request.user.id)
