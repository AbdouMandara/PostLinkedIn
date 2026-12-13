import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '../components/PageLoader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useSession } from '../hooks/useSession'
import { getErrorMessage } from '../lib/api'

/**
 * Protège tout l'espace `/app/*`.
 * - en cours de résolution : le cookie httpOnly est rafraîchi (écran d'attente) ;
 * - résolu à `null` : visiteur anonyme → `/join` ;
 * - erreur réseau : message + nouvelle tentative.
 */
export function RequireAuth() {
  const session = useSession()
  const location = useLocation()

  if (session.isPending) {
    return <PageLoader full label="Vérification de la session…" />
  }

  if (session.isError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas px-4">
        <Card className="w-full max-w-md p-6 text-center">
          <h1 className="font-display text-lg font-semibold text-ink">
            Impossible de vérifier ta session
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {getErrorMessage(session.error)}
          </p>
          <Button className="mt-5" onClick={() => session.refetch()}>
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  if (!session.data) {
    return (
      <Navigate
        to="/join"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  return <Outlet />
}

/** Sur `/join` : renvoie vers l'espace connecté si la session existe déjà. */
export function RedirectIfAuth() {
  const session = useSession()
  const location = useLocation()

  if (session.isPending) {
    return <PageLoader full label="Vérification de la session…" />
  }

  if (session.data) {
    // Reprend la destination d'origine si l'utilisateur en avait une.
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/join' ? from : '/app'} replace />
  }

  return <Outlet />
}
