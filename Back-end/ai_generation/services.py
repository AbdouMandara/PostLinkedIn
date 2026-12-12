import os
import logging
from ai_generation.models import AIGeneration
from django.core.exceptions import ObjectDoesNotExist

logger = logging.getLogger(__name__)

class AIGenerationService:
    """Service pour interagir avec l'API NVIDIA et générer du contenu."""

    def __init__(self):
        self.api_key = os.getenv("NVIDIA_API_KEY")
        if not self.api_key:
            logger.error("NVIDIA_API_KEY non défini dans l'environnement.")
            raise ValueError("Clé API NVIDIA manquante.")

    def generate_content(self, post_id: str, original_text: str) -> tuple[str, str]:
        """
        Appelle l'API NVIDIA pour générer deux versions de contenu (LinkedIn et X/Twitter).
        NOTE: Ceci est une simulation. L'implémentation réelle nécessiterait la librairie client NVIDIA.
        """
        logger.info(f"Lancement de la génération IA pour Post ID {post_id}...")

        # --- SIMULATION d'appel API réel ---\n        # Ici, on utiliserait self.api_key pour l'appel API.\n        linkedin_version = f"Version LinkedIn générée pour : {original_text[:50]}..."
        twitter_version = f"Version X/Twitter générée pour : {original_text[:50]}..."
        
        # Logique réelle: appeler le client NVIDIA
        # response = nvidia_client.generate(prompt=original_text, model="nvidia/nemotron-3.5-bolt-e4b", ...)

        logger.info("Génération IA simulée terminée.")
        return linkedin_version, twitter_version

# Note: Le modèle spécifique utilisé est 'nvidia/nemotron-3.5-bolt-e4b'
# Ce modèle doit être configuré dans le code du service, pas seulement dans le .env.
