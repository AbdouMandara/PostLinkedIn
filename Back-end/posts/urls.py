from django.urls import path, include
from rest_framework.routers import DefaultRouter
from posts.views import PostViewSet, PublicationViewSet, PublicationStatsViewSet

router = DefaultRouter()
router.register(r"posts", PostViewSet, basename="post")
router.register(r"publications", PublicationViewSet, basename="publication")
router.register(r"stats", PublicationStatsViewSet, basename="publicationstats")

urlpatterns = router.urls