import { Link, Outlet, useLocation } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Logo } from '../components/ui/Logo'

/**
 * Habillage des pages publiques : landing, rejoins-nous et 404.
 * En-tête sobre, contenu au centre, pied de page discret.
 */
export function PublicLayout() {
  const location = useLocation()
  // Inutile de proposer « Rejoins-nous » sur la page de connexion elle-même.
  const showJoinCta = location.pathname !== '/join'

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="site-header sticky top-0 z-10 backdrop-blur-xl">
        <div className="site-header-inner mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="rounded-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
            aria-label="!Pozterrr — accueil"
          >
            <Logo />
          </Link>

          <nav aria-label="Navigation publique" className="flex items-center gap-2">
            <a href="/#comment-ca-marche" className="hidden rounded-field px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-canvas hover:text-ink sm:inline-flex">
              Comment ça marche
            </a>
            {showJoinCta && <Link to="/join" className={buttonStyles({ size: 'sm' })}>Rejoins-nous</Link>}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="site-footer border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>!Pozterrr — de l'idée à la publication.</p>
          <p>© !Pozterrr</p>
        </div>
      </footer>
    </div>
  )
}
