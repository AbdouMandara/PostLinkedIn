from django.test import TestCase
from users.models import User
from posts.models import Post
from unittest.mock import patch
from posts.services import PostService
from ai_generation.models import AIGeneration
import uuid
from django.core.exceptions import ObjectDoesNotExist
from django.core.cache import cache
from rest_framework.test import APIClient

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


class PostViewSetIsolationTests(TestCase):
    """L'API ne doit jamais exposer les posts d'un autre utilisateur."""

    list_url = "/api/v1/posts/posts/"

    def setUp(self):
        # Compteur de throttle partagé avec le serveur de dev (Redis).
        cache.delete("throttle_anon_127.0.0.1")
        self.api = APIClient()
        self.alice = User.objects.create_user(
            username="alice", email="alice@example.com", password="motdepasse1"
        )
        self.bob = User.objects.create_user(
            username="bob", email="bob@example.com", password="motdepasse1"
        )
        self.alice_post = Post.objects.create(user=self.alice, text="Post d'Alice")
        self.bob_post = Post.objects.create(user=self.bob, text="Post de Bob")

    def test_list_requires_authentication(self):
        response = self.api.get(self.list_url)

        self.assertIn(response.status_code, (401, 403))

    def test_list_returns_only_my_posts(self):
        self.api.force_authenticate(self.alice)

        response = self.api.get(self.list_url)

        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual([post["text"] for post in results], ["Post d'Alice"])

    def test_cannot_retrieve_another_users_post(self):
        self.api.force_authenticate(self.alice)

        response = self.api.get(f"{self.list_url}{self.bob_post.id}/")

        self.assertEqual(response.status_code, 404)

    def test_cannot_generate_ai_on_another_users_post(self):
        self.api.force_authenticate(self.alice)

        response = self.api.post(f"{self.list_url}{self.bob_post.id}/generate_ai/")

        # 404 avant même l'appel au service IA : le post n'existe pas pour Alice.
        self.assertEqual(response.status_code, 404)


class GenerateAiEndpointTests(TestCase):
    """Contrat de `POST /posts/posts/{id}/generate_ai/` (consommé par le front)."""

    list_url = "/api/v1/posts/posts/"

    def setUp(self):
        cache.delete("throttle_anon_127.0.0.1")
        self.api = APIClient()
        self.alice = User.objects.create_user(
            username="alice", email="alice@example.com", password="motdepasse1"
        )
        self.post = Post.objects.create(user=self.alice, text="Mon idée de post")

    @patch(
        "posts.services.AIGenerationService.generate_content",
        return_value=("Version LinkedIn.", "Version X."),
    )
    def test_returns_status_message_and_both_versions(self, _generate):
        self.api.force_authenticate(self.alice)

        response = self.api.post(f"{self.list_url}{self.post.id}/generate_ai/")

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(sorted(body), ["message", "status", "versions"])
        self.assertEqual(sorted(body["versions"]), ["linkedin", "twitter"])
        self.assertEqual(body["versions"]["linkedin"], "Version LinkedIn.")
        self.assertEqual(body["versions"]["twitter"], "Version X.")

        # Les deux versions sont persistées pour l'historique.
        generation = AIGeneration.objects.get(post=self.post)
        self.assertEqual(generation.version_linkedin, "Version LinkedIn.")
        self.assertEqual(generation.version_x, "Version X.")