from rest_framework import serializers
from posts.models import Post, Publication, PublicationStats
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
        # Return stats if they exist, otherwise an empty structure
        if obj.publications.first().stats:
            return PublicationStatsSerializer(obj.publications.first().stats).data
        return {}

class PublicationSerializer(serializers.ModelSerializer):
    post_details = serializers.CharField(source='post.text', read_only=True)

    class Meta:
        model = Publication
        fields = ('id', 'platform', 'published_text', 'external_post_id', 'status', 'error_message', 'published_at', 'created_at', 'updated_at', 'post_details')

class PublicationStatsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PublicationStats
        fields = ('id', 'impressions', 'likes', 'comments', 'shares', 'clicks', 'raw_metrics', 'fetched_at', 'availability_status', 'unavailable_reason')