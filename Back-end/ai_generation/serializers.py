from rest_framework import serializers
from ai_generation.models import AIGeneration
from posts.models import Post

class AIGenerationSerializer(serializers.ModelSerializer):
    post_details = serializers.CharField(source='post.text', read_only=True)

    class Meta:
        model = AIGeneration
        fields = ('id', 'post', 'version_x', 'version_linkedin', 'model_used', 'prompt_version', 'status', 'error_message', 'created_at', 'updated_at', 'post_details', 'is_archived')
        read_only_fields = fields