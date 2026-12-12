from rest_framework import serializers
from posts.models import Post, Publication, PostAnalytics
from users.models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'first_name', 'last_name', 'connected_with_google', 'connected_with_x', 'connected_with_linkedin', 'date_joined')

class PostSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    publications = serializers.SerializerMethodField()
    stats = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ('id', 'user', 'text', 'url_media', 'created_at', 'updated_at', 'publications', 'stats')

    def get_publications(self, obj: Post):
        # Only return essential publication data
        return PublicationSerializer(obj.publications, many=True).data

    def get_stats(self, obj: Post):
        # Retourne l'historique de tous les relevés pour toutes les publications associées au Post
        # Cette méthode sera remplacée par un endpoint dédié GET /analytics/history/
        if obj.publications.exists():
            return PostAnalyticsSerializer(obj.publications.all().prefetch_related('analytics'), many=True).data
        return []

class PublicationSerializer(serializers.ModelSerializer):
    post_details = serializers.CharField(source='post.text', read_only=True)

    class Meta:
        model = Publication
        fields = ('id', 'platform', 'published_text', 'external_post_id', 'status', 'error_message', 'published_at', 'created_at', 'updated_at', 'post_details')

class PostAnalyticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostAnalytics
        fields = ('id', 'impressions', 'likes', 'comments', 'shares', 'clicks', 'engagement_rate', 'raw_metrics', 'collected_at', 'created_at')