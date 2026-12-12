from django.test import TestCase
from users.models import User
from posts.models import Post
from unittest.mock import patch
from posts.services import PostService
from ai_generation.models import AIGeneration
import uuid
from django.core.exceptions import ObjectDoesNotExist

class PostModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='password')
        self.post = Post.objects.create(user_id=self.user.id, text="Original post text", url_media="http://example.com/media")

    def test_post_creation_and_fields(self):
        self.assertEqual(self.post.user, self.user)
        self.assertEqual(self.post.text, "Original post text")
        self.assertIsNotNone(self.post.id)
        self.assertIsInstance(self.post.id, uuid.UUID)
        self.assertTrue(self.post.created_at)
        self.assertTrue(self.post.updated_at)

class PostGenerationServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', email='test@example.com', password='password')
        self.post = Post.objects.create(user_id=self.user.id, text="A compelling article summary for AI generation.", url_media="http://example.com/media")
        
        # Mock the AI generation call to ensure the test runs quickly without needing a real API key
        with patch('posts.services.AIGenerationService.generate_content') as mock_generate:
            mock_generate.return_value = ("LinkedIn Version Test", "Twitter Version Test")
            self.linkedin_version, self.version_x = PostService.generate_ai_content(post_id=str(self.post.id))

    def test_ai_content_generation_success(self):
        self.assertEqual(self.linkedin_version, "LinkedIn Version Test")
        self.assertEqual(self.version_x, "Twitter Version Test")
        # Verify AIGeneration record was created/updated
        ai_gen = AIGeneration.objects.get(post=self.post)
        self.assertEqual(ai_gen.version_linkedin, "LinkedIn Version Test")
        self.assertEqual(ai_gen.version_x, "Twitter Version Test")

    def test_ai_content_generation_post_not_found(self):
        with self.assertRaises(ObjectDoesNotExist):
            PostService.generate_ai_content(post_id=str(uuid.uuid4()))