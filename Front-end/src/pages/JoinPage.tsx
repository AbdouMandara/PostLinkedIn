import { PageHeader } from '../components/PageHeader'

/**
 * Page « Rejoins-nous » — `GET /join`.
 * Coquille : le formulaire (e-mail, mot de passe, Google) arrive à l'étape suivante.
 */
export default function JoinPage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16 sm:px-6">
      <PageHeader
        title="Rejoins-nous"
        description="Connecte-toi pour créer tes posts et retrouver ton historique."
      />
    </div>
  )
}
