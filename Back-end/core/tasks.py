from celery import shared_task
from posts.models import Post, Publication
from django.db import transaction
from django.conf import settings
from .celery import app
import logging

logger = logging.getLogger(__name__)

@shared_task(bind=True, name="core.publish_post")
def publish_post_task(self, post_id: str):
    """
    Tâche Celery principale pour prendre un Post et créer/mettre à jour ses publications
    sur X et LinkedIn.
    """
    try:
        # 1. Récupérer le Post
        post = Post.objects.get(id=post_id)
        
        # 2. Vérifier si des publications existent pour ce post
        publications = Publication.objects.filter(post=post)
        
        if not publications.exists():
            # Création initiale des publications
            logger.info(f"Création initiale des publications pour Post ID: {post_id}")
            
            # Définir le texte à publier (peut être le texte original ou le texte AI)
            text_to_publish = post.text
            
            # Créer les instances de publication en attente
            publications_to_create = [
                Publication(post=post, user=post.user, platform="X", published_text=text_to_publish, status="PENDING"),
                Publication(post=post, user=post.user, platform="LINKEDIN", published_text=text_to_publish, status="PENDING"),
            ]
            
            publications = Publication.objects.bulk_create(publications_to_create)

        # 3. Traiter les publications en attente
        pending_publications = publications.filter(status="PENDING")
        
        if not pending_publications.exists():
            logger.info(f"Toutes les publications du Post ID {post_id} sont déjà traitées ou en cours.")
            return {"status": "COMPLETED", "message": "No pending publications."}
            
        logger.info(f"Traitement des {pending_publications.count()} publications en attente pour Post ID: {post_id}")

        # Utilisation d'une transaction pour l'atomicité
        with transaction.atomic():
            for pub in pending_publications:
                try:
                    # 4. Logique d'API (Placeholder)
                    # Ici, on appellerait les clients X et LinkedIn avec les credentials de settings.
                    logger.info(f"Tentative de publication {pub.platform} pour Post ID {post_id}...")
                    
                    # SIMULATION: API Call success
                    # external_id, success = social_media_client.publish(pub.platform, pub.published_text)
                    
                    # Mise à jour de la publication en succès
                    pub.status = "PUBLISHED"
                    pub.external_post_id = f"external_{pub.platform}_{pub.pk}" # Simulation ID
                    pub.published_at = models.DateTimeField(auto_now=True)
                    pub.save()
                    logger.info(f"Publication {pub.platform} réussie. External ID: {pub.external_post_id}")
                    
                except Exception as e:
                    # Mise à jour en échec
                    pub.status = "FAILED"
                    pub.error_message = str(e)
                    pub.save()
                    logger.error(f"Échec de la publication {pub.platform} pour Post ID {post_id}: {e}")

        return {"status": "SUCCESS", "message": "All pending publications processed."}
