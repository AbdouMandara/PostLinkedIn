"""Tests d'isolation de l'API des générations IA."""

from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from ai_generation.models import AIGeneration
from posts.models import Post
from users.models import User


class AIGenerationViewSetIsolationTests(TestCase):
    """L'API ne doit jamais exposer les générations d'un autre utilisateur."""

    list_url = "/api/v1/ai/ai/"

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
        self.alice_generation = AIGeneration.objects.create(
            post=self.alice_post,
            version_linkedin="Version LinkedIn d'Alice",
            version_x="Version X d'Alice",
        )
        self.bob_generation = AIGeneration.objects.create(
            post=self.bob_post,
            version_linkedin="Version LinkedIn de Bob",
            version_x="Version X de Bob",
        )

    def test_list_requires_authentication(self):
        response = self.api.get(self.list_url)

        self.assertIn(response.status_code, (401, 403))

    def test_list_returns_only_my_generations(self):
        self.api.force_authenticate(self.alice)

        response = self.api.get(self.list_url)

        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["id"], str(self.alice_generation.id))
        self.assertEqual(results[0]["post_details"], "Post d'Alice")

    def test_cannot_retrieve_another_users_generation(self):
        self.api.force_authenticate(self.alice)

        response = self.api.get(f"{self.list_url}{self.bob_generation.id}/")

        self.assertEqual(response.status_code, 404)

    def test_cannot_create_a_generation_on_another_users_post(self):
        self.api.force_authenticate(self.alice)

        response = self.api.post(
            self.list_url, data={"post": str(self.bob_post.id)}
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("post", response.json())
        self.assertEqual(AIGeneration.objects.count(), 2)

    def test_can_create_a_generation_on_my_own_post(self):
        self.api.force_authenticate(self.alice)

        response = self.api.post(
            self.list_url, data={"post": str(self.alice_post.id)}
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(AIGeneration.objects.count(), 3)
