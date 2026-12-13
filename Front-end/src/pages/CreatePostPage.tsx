import { PageHeader } from '../components/PageHeader'

/**
 * Création de post — `GET /app/create`.
 * Coquille : champ d'idée, génération et les deux blocs « copier-coller »
 * à l'étape suivante.
 */
export default function CreatePostPage() {
  return (
    <div>
      <PageHeader
        title="Créer un post"
        description="Écris ton idée : PostBridge en sort deux versions à copier-coller."
      />
    </div>
  )
}
