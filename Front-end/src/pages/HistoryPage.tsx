import { PageHeader } from '../components/PageHeader'

/**
 * Historique — `GET /app/history`.
 * Coquille : liste paginée des générations à l'étape « historique ».
 */
export default function HistoryPage() {
  return (
    <div>
      <PageHeader
        title="Historique"
        description="Retrouve les posts que tu as créés et les versions générées."
      />
    </div>
  )
}
