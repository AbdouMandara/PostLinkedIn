import logging
import os

import requests
from ai_generation.models import AIGeneration
from django.core.exceptions import ObjectDoesNotExist

logger = logging.getLogger(__name__)

NVIDIA_BASE_URL = os.getenv("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com")
NVIDIA_CHAT_URL = f"{NVIDIA_BASE_URL.rstrip('/')}/v1/chat/completions"
NVIDIA_MODEL = os.getenv("NVIDIA_MODEL", "nvidia/nemotron-3.5-bolt-e4b")
REQUEST_TIMEOUT = int(os.getenv("NVIDIA_REQUEST_TIMEOUT", "30"))

# Paramètres d'inférence (compatibles avec le format OpenAI de NVIDIA NIM).
NVIDIA_TEMPERATURE = float(os.getenv("NVIDIA_TEMPERATURE", "1"))
NVIDIA_TOP_P = float(os.getenv("NVIDIA_TOP_P", "0.95"))
NVIDIA_MAX_TOKENS = int(os.getenv("NVIDIA_MAX_TOKENS", "1024"))
NVIDIA_SEED = os.getenv("NVIDIA_SEED")
NVIDIA_ENABLE_THINKING = os.getenv("NVIDIA_ENABLE_THINKING", "true").lower() == "true"


class AIGenerationError(Exception):
    """Erreur lors de l'appel à l'API NVIDIA (clé invalide, quota, réseau…)."""


class AIGenerationService:
    """Service pour générer du contenu via l'API NVIDIA (Nemotron / LLM)."""

    def __init__(self):
        self.api_key = os.getenv("NVIDIA_API_KEY", "").strip()
        if not self.api_key:
            logger.error("NVIDIA_API_KEY non défini dans l'environnement.")
            raise ValueError("Clé API NVIDIA manquante.")

    def _call_nvidia(self, prompt: str) -> str:
        """Appelle l'API NVIDIA NIM (chat/completions) et retourne le texte généré."""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        payload = {
            "model": NVIDIA_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": NVIDIA_TEMPERATURE,
            "top_p": NVIDIA_TOP_P,
            "max_tokens": NVIDIA_MAX_TOKENS,
            "stream": False,
            "parallel_tool_calls": True,
            "chat_template_kwargs": {"enable_thinking": NVIDIA_ENABLE_THINKING},
        }
        if NVIDIA_SEED is not None:
            try:
                payload["seed"] = int(NVIDIA_SEED)
            except ValueError:
                logger.warning("NVIDIA_SEED ignoré (non numérique) : %s", NVIDIA_SEED)

        try:
            response = requests.post(
                NVIDIA_CHAT_URL,
                headers=headers,
                json=payload,
                timeout=REQUEST_TIMEOUT,
            )
        except requests.RequestException as exc:
            logger.warning("API NVIDIA injoignable : %s", exc)
            raise AIGenerationError(
                "L'API NVIDIA est momentanément injoignable."
            ) from exc

        if not response.ok:
            logger.warning(
                "API NVIDIA erreur HTTP %s : %s",
                response.status_code,
                response.text[:200],
            )
            raise AIGenerationError(
                f"L'API NVIDIA a répondu une erreur (HTTP {response.status_code})."
            )

        try:
            data = response.json()
        except ValueError as exc:
            logger.warning("Réponse NVIDIA illisible : %s", exc)
            raise AIGenerationError("Réponse de l'API NVIDIA illisible.") from exc

        try:
            message = data["choices"][0]["message"]
            content = message.get("content") or message.get("reasoning_content")
            return self._deduplicate(content.strip())
        except (KeyError, IndexError, TypeError, AttributeError) as exc:
            logger.warning("Réponse NVIDIA inattendue : %s", data)
            raise AIGenerationError(
                "La réponse de l'API NVIDIA ne contient pas de texte généré."
            ) from exc

    def generate_content(self, post_id: str, original_text: str) -> tuple[str, str]:
        """
        Génère deux versions de contenu adaptées à chaque réseau social
        via l'API NVIDIA (appel réel, pas de simulation).
        """
        logger.info(f"Lancement de la génération IA NVIDIA pour Post ID {post_id}...")

        linkedin_version = self._call_nvidia(
            self._linkedin_prompt(original_text)
        )
        twitter_version = self._call_nvidia(
            self._twitter_prompt(original_text)
        )

        logger.info("Génération IA NVIDIA terminée.")
        return linkedin_version, twitter_version

    @staticmethod
    def _deduplicate(text: str) -> str:
        """Supprime une éventuelle duplication exacte du contenu généré.

        Certains modèles NVIDIA retournent le texte deux fois de suite
        (une fois dans le contenu, une fois dans le raisonnement, ou
        simplement doublé dans le champ ``content``). On ne garde qu'une
        seule occurrence quand le texte est exactement deux moitiés
        identiques, séparées ou non par une ligne vide.
        """
        if not text:
            return text

        # Cas 1 : deux moitiés identiques concaténées directement.
        n = len(text)
        if n % 2 == 0:
            half = n // 2
            if text[:half] == text[half:]:
                return text[:half].strip()

        # Cas 2 : deux blocs identiques séparés par une ou plusieurs lignes vides.
        lines = text.split("\n")
        if len(lines) % 2 == 0 and len(lines) > 0:
            half = len(lines) // 2
            if lines[:half] == lines[half:]:
                return "\n".join(lines[:half]).strip()

        return text

    @staticmethod
    def _linkedin_prompt(text: str) -> str:
        return (
            "Tu es un rédacteur expert LinkedIn. Réécris le texte ci-dessous en une "
            "version professionnelle, structurée et engageante pour LinkedIn. "
            "Ajoute un émoji pertinent en début, un appel à l'action, et 2-3 hashtags. "
            "Ne retourne QUE le texte final, sans introduction ni commentaire.\n\n"
            f"Texte : {text}"
        )

    @staticmethod
    def _twitter_prompt(text: str) -> str:
        return (
            "Tu es un rédacteur expert X (Twitter). Réécris le texte ci-dessous en une "
            "version courte, directe et percutante, adaptée aux codes de X : "
            "accroche forte dès la première ligne, ton conversationnel, "
            "phrases courtes, 1 à 3 hashtags pertinents maximum, 1 ou 2 émojis "
            "au plus, et un appel à l'action léger ou une question pour engager. "
            "Respecte impérativement la limite de 280 caractères. "
            "Mets les sauts de ligne pour aérer la lecture. "
            "Ne retourne QUE le texte final, sans introduction ni commentaire.\n\n"
            f"Texte : {text}"
        )

# Note: Le modèle spécifique utilisé est configurable via NVIDIA_MODEL
# (défaut : nvidia/nemotron-3.5-bolt-e4b sur NVIDIA NIM).
