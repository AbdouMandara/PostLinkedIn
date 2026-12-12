from django.urls import path, include
from rest_framework.routers import DefaultRouter
from posts.views import PostViewSet, PublicationViewSet, AnalyticsViewSet

router = DefaultRouter()
router.register(r"posts", PostViewSet, basename="post")
router.register(r"publications", PublicationViewSet, basename="publication")
router.register(r"publications/(?P<publication_pk>[^/.]+)/analytics", AnalyticsViewSet, basename="publicationanalytics")

urlpatterns = router.urls