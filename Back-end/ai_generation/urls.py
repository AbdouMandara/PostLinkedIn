from django.urls import path, include
from rest_framework.routers import DefaultRouter
from ai_generation.views import AIGenerationViewSet

router = DefaultRouter()
router.register(r"ai", AIGenerationViewSet, basename="ai-generation")

urlpatterns = router.urls