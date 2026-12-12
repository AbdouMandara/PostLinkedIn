from django.db import transaction
from posts.models import Post, AIGeneration
from ai_generation.services import AIGenerationService
from django.core.exceptions import ObjectDoesNotExist
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class PostService:
    """Service métier pour gérer la création et la génération de contenu IA pour un Post."""

    @staticmethod
    def create_post(user_id: str, original_text: str, url_media: str) -> Post:
        """Crée un nouveau Post."""
        try:
            post = Post.objects.create(user_id=user_id, text=original_text, url_media=url_media)
            logger.info(f"Post créé avec ID {post.id}.")
            return post
        except Exception as e:
            logger.error(f"Erreur lors de la création de Post: {e}")
            raise

    @staticmethod
    def generate_ai_content(post_id: str) -> tuple[str, str]:
        """
        Déclenche la génération IA pour un Post et enregistre les résultats.
        Retourne les deux versions générées (LinkedIn et X/Twitter).
        """
        try:
            post = Post.objects.get(id=post_id)
            
            # 1. Générer le contenu via le service IA
            ai_service = AIGenerationService()
            linkedin_version, twitter_version = ai_service.generate_content(
                post_id=str(post.id), 
                original_text=post.text
            )
            
            # 2. Créer/Mettre à jour l'enregistrement de génération IA
            ai_gen, created = AIGeneration.objects.update_or_create(
                post=post,
                defaults={
                    'version_linkedin': linkedin_version,
                    'version_twitter': twitter_version,
                    'generated_at': datetime.now()
                }
            )
            
            logger.info(f"Contenu IA généré et enregistré pour Post ID {post_id}.")
            return linkedin_version, twitter_version
        
        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Post non trouvé pour la génération IA.")
        except ValueError as e:
            # Capture les erreurs de la clé API manquante ou autres validations IA
            logger.error(f"Erreur de génération IA: {e}")
            raise
        except Exception as e:
            logger.error(f"Erreur générale lors de la génération IA pour Post ID {post_id}: {e}")
            raise

# Les services PublicationService et PostAnalyticsService ont été supprimés car le workflow 
# ne nécessite plus de modélisation de publication ou d'analyse automatisée, 
# le contenu est désormais copié manuellement par l'utilisateur.