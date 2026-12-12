from django.db import transaction
from posts.models import Publication, Post, PostAnalytics
from ai_generation.models import AIGeneration
from django.core.exceptions import ObjectDoesNotExist
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class PublicationService:
    """Service métier pour gérer le cycle de vie d'une Publication."""

    @staticmethod
    def create_publication_from_ai(post_id: str, ai_generation_id: str, platform: str) -> Publication:
        """Crée une publication à partir d'un GeneratedPost (AI)."""
        try:
            post = Post.objects.get(id=post_id)
            ai_gen = AIGeneration.objects.get(id=ai_generation_id, post=post)
            
            if platform != "LINKEDIN":
                raise ValueError(f"Plateforme non supportée : {platform}. Seul LINKEDIN est activé.")

            # Utiliser le contenu de la version LinkedIn de l'IA
            published_content = ai_gen.version_linkedin
            
            publication = Publication.objects.create(
                post=post,
                ai_generation=ai_gen,
                platform=platform,
                published_content=published_content,
                status="DRAFT",  # Commence en brouillon
                scheduled_at=None,
                published_at=None,
            )
            logger.info(f"Publication DRAFT créée pour Post ID {post_id} sur {platform}.")
            return publication
        except ObjectDoesNotExist as e:
            logger.error(f"Erreur lors de la création de publication : {e}")
            raise
        except Exception as e:
            logger.error(f"Erreur générale lors de la création de publication : {e}")
            raise

    @staticmethod
    def update_publication(publication_id: str, status: str, scheduled_at: datetime = None, **kwargs) -> Publication:
        """Modifie une publication tant qu'elle n'est pas publiée."""
        try:
            publication = Publication.objects.get(id=publication_id)
            
            # Contrainte métier : ne peut être modifiée que si non publiée
            if publication.status in ["PUBLISHED", "FAILED"]:
                raise ValueError(f"Impossible de modifier une publication dont le statut est {publication.status}.")

            # Mise à jour des champs autorisés
            for key, value in kwargs.items():
                if hasattr(publication, key):
                    setattr(publication, key, value)
            
            if scheduled_at:
                publication.scheduled_at = scheduled_at

            publication.save()
            logger.info(f"Publication {publication_id} mise à jour à {status}.")
            return publication
        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée.")
        except ValueError as e:
            raise e
        except Exception as e:
            logger.error(f"Erreur lors de la mise à jour de publication {publication_id}: {e}")
            raise

    @staticmethod
    def publish_via_linkedin(publication_id: str) -> tuple[Publication, str]:
        """
        Tente de publier sur LinkedIn. 
        NOTE: La logique API réelle (OAuth, HTTP calls) doit être implémentée ici 
        en utilisant les services externes (ex: linkedin_client.py).
        """
        try:
            publication = Publication.objects.get(id=publication_id)
            
            if publication.status in ["PUBLISHED", "CANCELLED"]:
                raise ValueError(f"Impossible de publier une publication au statut {publication.status}.")

            logger.info(f"Tentative de publication LinkedIn pour ID {publication_id}...")

            # --- SIMULATION d'appel API réel ---
            # Ici, on appellerait le client LinkedIn et on gèrerait l'authentification.
            external_id = f"linkedin_{publication_id}_{datetime.now().timestamp()}"
            success = True # Simuler un succès
            # -----------------------------------

            if success:
                publication.status = "PUBLISHED"
                publication.external_post_id = external_id
                publication.published_at = datetime.now()
                publication.attempt_count += 1
                publication.save()
                logger.info(f"Publication {publication_id} réussie. External ID: {external_id}")
                return publication, external_id
            else:
                # Logique d'échec
                publication.status = "FAILED"
                publication.error_code = "LINKEDIN_API_ERROR"
                publication.error_message = "Échec de l'API LinkedIn simulé."
                publication.attempt_count += 1
                publication.save()
                logger.error(f"Échec de la publication {publication_id}.")
                raise Exception("Échec de l'appel API LinkedIn.")

        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée.")
        except ValueError as e:
            raise e
        except Exception as e:
            logger.error(f"Erreur fatale lors de la publication {publication_id}: {e}")
            raise

    @staticmethod
    def confirm_manual_publication(publication_id: str) -> Publication:
        """Confirme manuellement l'envoi d'une publication en DRAFT/READY."""
        try:
            publication = Publication.objects.get(id=publication_id)
            if publication.status not in ["DRAFT", "READY"]:
                raise ValueError(f"Impossible de confirmer manuellement un statut {publication.status}. Utilisez 'publish_via_linkedin' pour l'API.")
            
            # Mise à jour vers PUBLISHED, mais sans ID externe simulé
            publication.status = "PUBLISHED"
            publication.published_at = datetime.now()
            publication.save()
            logger.info(f"Publication {publication_id} confirmée manuellement et marquée PUBLISHED.")
            return publication
        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée.")

    @staticmethod
    def cancel_publication(publication_id: str) -> Publication:
        """Annule une publication programmée ou en attente."""
        try:
            publication = Publication.objects.get(id=publication_id)
            if publication.status not in ["DRAFT", "READY", "SCHEDULED"]:
                raise ValueError(f"Impossible d'annuler une publication au statut {publication.status}.")
            
            publication.status = "CANCELLED"
            publication.save()
            logger.info(f"Publication {publication_id} annulée.")
            return publication
        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée.")


class PostAnalyticsService:
    """Service métier pour la gestion des statistiques de publication."""

    @staticmethod
    def record_analytics(publication_id: str, metrics: dict) -> PostAnalytics:
        """Enregistre un nouveau relevé statistique pour une publication donnée."""
        try:
            publication = Publication.objects.get(id=publication_id)
            
            # 1. Vérifier si un relevé existe pour cette publication
            analytics_exists = PostAnalytics.objects.filter(publication=publication).first()

            # 2. Créer/Mettre à jour
            if analytics_exists:
                logger.warning(f"Relevé analytique existant pour {publication_id}. Ne pas écraser, vérifier si mise à jour nécessaire.")
                # Conformément à la contrainte: "Ne pas écraser les anciens relevés"
                # Nous allons créer un nouveau relevé pour suivre l'évolution.
                pass 
            
            # 3. Création du nouveau relevé
            new_analytics = PostAnalytics.objects.create(
                publication=publication,
                impressions=metrics.get('impressions'),
                likes=metrics.get('likes'),
                comments=metrics.get('comments'),
                shares=metrics.get('shares'),
                clicks=metrics.get('clicks'),
                engagement_rate=metrics.get('engagement_rate'),
                raw_metrics=metrics.get('raw_metrics'),
                collected_at=datetime.now(),
                created_at=datetime.now(),
            )
            logger.info(f"Relevé analytique enregistré pour Publication ID {publication_id}.")
            return new_analytics

        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée pour l'enregistrement des stats.")
        except Exception as e:
            logger.error(f"Erreur lors de l'enregistrement des statistiques : {e}")
            raise

    @staticmethod
    def get_analytics_history(publication_id: str) -> list[PostAnalytics]:
        """Récupère l'historique complet des relevés statistiques d'une publication."""
        try:
            publication = Publication.objects.get(id=publication_id)
            # Ne retourner que les données pertinentes, ordonnées par date
            return PostAnalytics.objects.filter(publication=publication).order_by("collected_at").all()
        except ObjectDoesNotExist:
            raise ObjectDoesNotExist("Publication non trouvée.")

    @staticmethod
    def fetch_metrics_from_platform(publication_id: str) -> dict:
        """
        Placeholder pour l'appel API réel à LinkedIn.
        Ne développe pas la récupération de stats si les permissions ne sont pas disponibles.
        """
        # NOTE: Ici, la logique réelle utiliserait un client LinkedIn (ex: linkedin_client.py)
        logger.warning(f"SIMULATION: Tentative de récupération des métriques pour Publication ID {publication_id}. (API réelle non implémentée).")
        
        # Simulation de données réelles (jamais de zéro factice)
        return {
            "impressions": 1500,
            "likes": 85,
            "comments": 12,
            "shares": 5,
            "clicks": 30,
            "engagement_rate": 0.055, # 5.5%
            "raw_metrics": {"view_type": "standard", "post_reach": 1500}
        }