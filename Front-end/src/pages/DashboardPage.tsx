import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, PenAlt, Sparkles } from '@getpapillon/papicons'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/ui/Card'
import { buttonStyles } from '../components/ui/buttonStyles'
import { useAiHistory } from '../hooks/useAiHistory'
import { usePosts } from '../hooks/usePosts'
import { getErrorMessage } from '../lib/api'
import { cn } from '../lib/cn'
import {
  formatDateTime,
  generationStatusLabel,
  truncate,
} from '../lib/format'

/** Nombre d'éléments montrés dans chaque aperçu. */
const LAST_POSTS = 5
const LAST_GENERATIONS = 3

interface StatProps {
  label: string
  value: number
  icon: ComponentType<{ size?: number }>
}

function Stat({ label, value, icon: Icon }: StatProps) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-field bg-brand-soft text-brand-light">
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="font-display text-2xl font-semibold leading-none text-ink">
          {value}
        </p>
        <p className="mt-1.5 truncate text-sm text-ink-soft">{label}</p>
      </div>
    </Card>
  )
}

function StatSkeleton() {
  return (
    <Card className="flex items-center gap-4 p-5" aria-hidden="true">
      <span className="size-10 shrink-0 animate-pulse rounded-field bg-canvas motion-reduce:animate-none" />
      <div className="flex-1 space-y-2">
        <span className="block h-6 w-12 animate-pulse rounded bg-canvas motion-reduce:animate-none" />
        <span className="block h-4 w-24 animate-pulse rounded bg-canvas motion-reduce:animate-none" />
      </div>
    </Card>
  )
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <Card className="p-5" aria-hidden="true">
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <span
            key={index}
            className="block h-4 w-full animate-pulse rounded bg-canvas motion-reduce:animate-none"
          />
        ))}
      </div>
    </Card>
  )
}

/**
 * Tableau de bord — `GET /app`.
 *
 * Les compteurs sont le `count` de la première page des deux listes
 * paginées (20 éléments par page) : l'API n'expose aucun endpoint de
 * statistiques.
 */
export default function DashboardPage() {
  const posts = usePosts()
  const history = useAiHistory()

  const loading = posts.isPending || history.isPending
  const failed = posts.isError || history.isError

  const firstPostPage = posts.data?.pages[0]
  const firstHistoryPage = history.data?.pages[0]

  const postCount = firstPostPage?.count ?? 0
  const generationCount = firstHistoryPage?.count ?? 0

  const latestPosts = firstPostPage?.results.slice(0, LAST_POSTS) ?? []
  const latestGenerations =
    firstHistoryPage?.results.slice(0, LAST_GENERATIONS) ?? []

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Tableau de bord"
          description="Un aperçu de tes posts et de tes dernières générations."
        />
        <div role="status" className="space-y-6">
          <p className="sr-only">Chargement du tableau de bord…</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatSkeleton />
            <StatSkeleton />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ListSkeleton rows={4} />
            <ListSkeleton rows={3} />
          </div>
        </div>
      </div>
    )
  }

  if (failed) {
    const message = getErrorMessage(posts.error ?? history.error)

    return (
      <div>
        <PageHeader
          title="Tableau de bord"
          description="Un aperçu de tes posts et de tes dernières générations."
        />
        <Card role="alert" className="p-6 text-center">
          <p className="text-sm leading-relaxed text-error">{message}</p>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => {
                void posts.refetch()
                void history.refetch()
              }}
              className={buttonStyles({ variant: 'outline' })}
            >
              Réessayer
            </button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Un aperçu de tes posts et de tes dernières générations."
      />

      <section aria-label="Statistiques" className="grid gap-4 sm:grid-cols-2">
        <Stat label="Posts écrits" value={postCount} icon={PenAlt} />
        <Stat label="Versions générées" value={generationCount} icon={Sparkles} />
      </section>

      {postCount === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">
            Aucun post pour l’instant
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
            Écris une idée : PostBridge s’occupe des versions LinkedIn et X.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/app/create" className={buttonStyles()}>
              Créer un post
              <ArrowRight size={18} />
            </Link>
          </div>
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="titre-posts" className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2
                id="titre-posts"
                className="font-display text-base font-semibold text-ink"
              >
                Derniers posts
              </h2>
              <span className="text-xs text-ink-mute">
                {postCount} au total
              </span>
            </div>

            <Card>
              <ul className="divide-y divide-line">
                {latestPosts.map((post) => (
                  <li key={post.id} className="flex gap-3 px-4 py-3.5">
                    <span className="mt-0.5 shrink-0 text-xs text-ink-mute">
                      {formatDateTime(post.created_at)}
                    </span>
                    <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink">
                      {truncate(post.text, 120)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          <section aria-labelledby="titre-generations" className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2
                id="titre-generations"
                className="font-display text-base font-semibold text-ink"
              >
                Dernières générations
              </h2>
              <Link
                to="/app/history"
                className="shrink-0 rounded-field text-xs font-medium text-brand-light transition duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                Voir l’historique
              </Link>
            </div>

            <Card>
              <ul className="divide-y divide-line">
                {latestGenerations.map((generation) => (
                  <li key={generation.id} className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'rounded-field px-2 py-0.5 text-[11px] font-medium',
                          generation.status === 'SUCCESS'
                            ? 'bg-brand-soft text-brand-light'
                            : 'bg-canvas text-ink-soft',
                        )}
                      >
                        {generationStatusLabel(generation.status)}
                      </span>
                      <span className="text-xs text-ink-mute">
                        {formatDateTime(generation.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink">
                      {truncate(generation.post_details, 120)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        </div>
      )}
    </div>
  )
}
