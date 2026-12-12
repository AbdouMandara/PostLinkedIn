from rest_framework import serializers
from posts.models import Post
from users.models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'first_name', 'last_name', 'connected_with_google', 'connected_with_x', 'connected_with_linkedin', 'date_joined')

class PostSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Post
        fields = ('id', 'user', 'text', 'url_media', 'created_at', 'updated_at')