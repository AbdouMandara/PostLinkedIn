import { PageHeader } from '../components/PageHeader'

/**
 * Tableau de bord — `GET /app`.
 * Coquille : compteurs et aperçu des derniers posts à l'étape « dashboard ».
 */
export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Un aperçu de tes posts et de tes dernières générations."
      />
    </div>
  )
}
