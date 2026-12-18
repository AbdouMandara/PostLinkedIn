import type { ComponentType } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Clock, Home, Logout, Sparkles } from '@getpapillon/papicons'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Logo } from '../components/ui/Logo'
import { useLogout, useSession } from '../hooks/useSession'
import { cn } from '../lib/cn'

interface Tab {
  to: string
  label: string
  icon: ComponentType<{ size?: number }>
  end?: boolean
}

/** Les trois onglets de l'espace connecté. */
const tabs: Tab[] = [
  { to: '/app', label: 'Tableau de bord', icon: Home, end: true },
  { to: '/app/create', label: 'Créer un post', icon: Sparkles },
  { to: '/app/history', label: 'Historique', icon: Clock },
]

function tabClassName(isActive: boolean) {
  return cn(
    'inline-flex h-9 items-center gap-2 rounded-field px-2.5 text-sm font-medium',
    'transition duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35',
    'motion-safe:active:scale-[0.98]',
    isActive
      ? 'bg-brand-soft text-brand-light'
      : 'text-ink-soft hover:bg-canvas hover:text-ink',
  )
}

/**
 * Habillage de l'espace connecté : navigation persistante et déconnexion.
 * Le contenu de chaque onglet est rendu par `<Outlet />`.
 */
export function AppLayout() {
  const session = useSession()
  const logout = useLogout()
  const navigate = useNavigate()

  const profileUrl = session.data?.photo_url || null

  function handleLogout() {
    logout.mutate(undefined, {
      onSettled: () => navigate('/join', { replace: true }),
    })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
          <Link
            to="/app"
            className="shrink-0 rounded-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
            aria-label="!Pozterrr — tableau de bord"
          >
            {profileUrl ? (
              <img
                src={profileUrl}
                alt="Photo de profil"
                className="size-8 shrink-0 rounded-full border border-line object-cover"
              />
            ) : (
              <>
                <Logo className="hidden sm:inline-flex" />
                <Logo withText={false} className="sm:hidden" />
              </>
            )}
          </Link>

          <nav
            aria-label="Navigation principale"
            className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto"
          >
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                aria-label={tab.label}
                className={({ isActive }) => tabClassName(isActive)}
              >
                <tab.icon size={18} />
                <span className="hidden sm:inline">{tab.label}</span>
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            aria-busy={logout.isPending || undefined}
            aria-label="Se déconnecter"
            className={cn(
              buttonStyles({ variant: 'ghost', size: 'sm' }),
              'shrink-0',
            )}
          >
            <Logout size={18} />
            <span className="hidden sm:inline">Se déconnecter</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
