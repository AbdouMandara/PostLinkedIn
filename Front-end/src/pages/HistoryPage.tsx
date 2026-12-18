import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Copy } from '@getpapillon/papicons'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/ui/Card'
import { buttonStyles } from '../components/ui/buttonStyles'
import { useAiHistory } from '../hooks/useAiHistory'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { archiveGeneration } from '../services/ai.service'
import { EyeIcon } from '../components/ui/EyeIcon'
import { getErrorMessage } from '../lib/api'
import { cn } from '../lib/cn'
import {
  formatDateTime,
  generationStatusLabel,
  truncate,
} from '../lib/format'

/** Nombre de générations chargées par page (le backend en envoie 20). */
const PER_PAGE = 20

type ArchiveFilter = 'all' | 'archived' | 'active'

const FILTERS: { value: ArchiveFilter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'archived', label: 'Archivées' },
  { value: 'active', label: 'Actives' },
]

/** Icône de filtre (tuyaux de poêle) pour ouvrir le menu. */
function FilterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 stroke-current text-ink-soft"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 7v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7" />
      <path d="M7 13v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-6" />
      <path d="M17 13v6a2 2 0 0 0-2 2H7a2 2 0 0 0-2-2v-6" />
    </svg>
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

interface VersionProps {
  title: string
  text: string
  copied: boolean
  failed: boolean
  onCopy: () => void
}

/** Un bloc « copier-coller » : titre, texte intégral, bouton de copie. */
function Version({ title, text, copied, failed, onCopy }: VersionProps) {
  return (
    <Card role="group" aria-label={title} className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {title}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className={buttonStyles({ variant: 'soft', size: 'sm' })}
        >
          <Copy size={16} />
          <span aria-live="polite">{copied ? 'Copié !' : 'Copier'}</span>
        </button>
      </div>

      <p className="flex-1 whitespace-pre-wrap px-4 py-4 text-sm leading-relaxed text-ink">
        {text}
      </p>

      {failed && (
        <p role="alert" className="px-4 pb-3 text-xs leading-relaxed text-error">
          Copie impossible : sélectionne le texte et copie-le à la main.
        </p>
      )}
    </Card>
  )
}

interface GenerationCardProps {
  generation: {
    id: string
    post_details: string
    version_x: string
    version_linkedin: string
    status: string
    created_at: string
    is_archived: boolean
  }
  /** Id de la génération dépliée, `null` si aucune. */
  expandedId: string | null
  /** Bascule l’état déplié de cette génération. */
  onToggle: () => void
  copy: (id: string, text: string) => Promise<void>
  copiedId: string | null
  failedId: string | null
  /** Archive ou désarchive cette génération. */
  onArchive: (isArchived: boolean) => void
  archivingId: string | null
}

/** Une génération repliée : idée, statut, date, et le bouton d’affichage. */
function GenerationCard({
  generation,
  expandedId,
  onToggle,
  copy,
  copiedId,
  failedId,
  onArchive,
  archivingId,
}: GenerationCardProps) {
  const { id, post_details, status, created_at, is_archived } = generation
  const expanded = expandedId === id
  const archiving = archivingId === id

  return (
    <Card role="group" aria-label={id} className="flex flex-col gap-4 p-0">
      <div className="px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 text-sm leading-relaxed text-ink">
            {truncate(post_details, 140)}
          </p>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'rounded-field px-2 py-0.5 text-[11px] font-medium',
                status === 'SUCCESS'
                  ? 'bg-brand-soft text-brand-light'
                  : 'bg-canvas text-ink-soft',
              )}
            >
              {generationStatusLabel(status)}
            </span>
            <EyeIcon archived={is_archived} />
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-mute">
          {formatDateTime(created_at)}
        </p>
      </div>

      <button
        type="button"
        onClick={onToggle}
        className={cn(
          buttonStyles({ variant: 'primary', size: 'sm' }),
          'w-full text-left shadow-soft',
        )}
      >
        {expanded ? 'Masquer les versions' : 'Afficher les deux versions'}
        <ArrowRight
          size={14}
          className={cn('shrink-0', expanded ? 'rotate-180' : '')}
        />
      </button>

      <button
        type="button"
        onClick={() => void onArchive(!is_archived)}
        disabled={archiving}
        aria-busy={archiving || undefined}
        className={cn(
          buttonStyles({ variant: 'ghost', size: 'sm' }),
          'w-full text-left',
          is_archived
            ? 'bg-error/10 text-error hover:bg-error/20'
            : 'text-ink-soft hover:bg-canvas hover:text-ink',
        )}
      >
        {archiving ? (is_archived ? 'Restauration…' : 'Archivage…') : is_archived ? 'Restaurer' : 'Archiver'}
      </button>

      {expanded && (
        <div className="border-t border-line px-4 pb-4 grid gap-3 lg:grid-cols-2">
          <Version
            title="LinkedIn"
            text={generation.version_linkedin}
            copied={copiedId === `${id}-linkedin`}
            failed={failedId === `${id}-linkedin`}
            onCopy={() => copy(`${id}-linkedin`, generation.version_linkedin)}
          />
          <Version
            title="X"
            text={generation.version_x}
            copied={copiedId === `${id}-x`}
            failed={failedId === `${id}-x`}
            onCopy={() => copy(`${id}-x`, generation.version_x)}
          />
        </div>
      )}
    </Card>
  )
}

/**
 * Historique — `GET /app/history`.
 *
 * Liste paginée des générations IA (20 par page) : un bouton
 * « Charger 20 de plus » suit le `next` renvoyé par l’API, sans
 * recharger la page. Chaque génération est dépliable pour voir et
 * copier ses deux versions, et peut être archivée ou restaurée.
 */
export default function HistoryPage() {
  const history = useAiHistory()
  const { copy, copiedId, failedId } = useCopyToClipboard()

  const pages = history.data?.pages ?? []
  const allGenerations = pages.flatMap((page) => page.results)

  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [archivingId, setArchivingId] = useState<string | null>(null)

  const initialLoading = history.isPending && allGenerations.length === 0
  const failed = history.isError

  const totalCount = pages[0]?.count ?? 0
  const hasMore = Boolean(history.hasNextPage)

  // Filtre les générations selon le filtre d’archivage.
  const generations = allGenerations.filter((g) => {
    if (archiveFilter === 'archived') return g.is_archived
    if (archiveFilter === 'active') return !g.is_archived
    return true
  })

  const archivedCount = allGenerations.filter((g) => g.is_archived).length
  const activeCount = allGenerations.filter((g) => !g.is_archived).length

  async function toggleArchive(id: string, isArchived: boolean) {
    setArchivingId(id)
    try {
      await archiveGeneration(id, isArchived)
      void history.refetch()
    } catch {
      // L’erreur est affichée par le bouton via l’état archiving qui retombe.
    } finally {
      setArchivingId(null)
    }
  }

  return (
    <div className="relative">
      <PageHeader
        title="Historique"
        description={
          totalCount > 0
            ? `${totalCount} génération${totalCount > 1 ? 's' : ''} retrouvée${
                totalCount > 1 ? 's' : ''
              }.`
            : "Tu n'as encore généré aucune version. Crée un post pour commencer."
        }
        actions={
          <button
            type="button"
            onClick={() => setFilterOpen(!filterOpen)}
            aria-expanded={filterOpen}
            aria-label="Filtrer les générations"
            className={cn(
              'rounded-field p-2 text-ink-soft hover:bg-canvas hover:text-ink',
              filterOpen && 'bg-brand-soft text-brand-light',
            )}
          >
            <FilterIcon />
          </button>
        }
      />

      {filterOpen && (
        <div className="mt-1 w-48 bg-base-100 border border-line rounded-box shadow-lg z-50">
          {FILTERS.map((f) => {
            const isActive = archiveFilter === f.value
            const count =
              f.value === 'all'
                ? totalCount
                : f.value === 'archived'
                  ? archivedCount
                  : activeCount
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setArchiveFilter(f.value)
                  setFilterOpen(false)
                }}
                className={cn(
                  buttonStyles({ variant: 'ghost', size: 'sm' }),
                  'w-full text-left px-4 py-2',
                  isActive && 'bg-brand-soft text-brand-light',
                )}
              >
                <span className="flex-1">{f.label}</span>
                <span className="text-xs">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      {initialLoading && (
        <div role="status" className="space-y-6">
          <p className="sr-only">Chargement de l’historique…</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <ListSkeleton rows={4} />
            <ListSkeleton rows={4} />
          </div>
        </div>
      )}

      {!initialLoading && generations.length === 0 && !failed && (
        <Card className="mt-6 p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">
            Aucune génération pour l’instant
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
            Écris une idée sur /app/create : !Pozterrr en sort deux versions,
            qui restent ici.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/app/create" className={buttonStyles()}>
              Créer un post
              <ArrowRight size={18} />
            </Link>
          </div>
        </Card>
      )}

      {generations.length > 0 && (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-2">
            {generations.map((generation) => (
              <GenerationCard
                key={generation.id}
                generation={generation}
                expandedId={expandedId}
                onToggle={() =>
                  setExpandedId(expandedId === generation.id ? null : generation.id)
                }
                copy={async (copyId, text) => {
                  await copy(copyId, text)
                }}
                copiedId={copiedId}
                failedId={failedId}
                onArchive={(isArchived) => void toggleArchive(generation.id, isArchived)}
                archivingId={archivingId}
              />
            ))}
          </section>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={history.isFetching}
                aria-busy={history.isFetching || undefined}
                onClick={() => void history.fetchNextPage()}
                className={buttonStyles()}
              >
                {history.isFetching ? 'Chargement…' : `Charger ${PER_PAGE} de plus`}
              </button>
            </div>
          )}
        </>
      )}

      {failed && (
        <Card role="alert" className="mt-6 p-6 text-center">
          <p className="text-sm leading-relaxed text-error">
            {getErrorMessage(history.error)}
          </p>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => void history.refetch()}
              className={buttonStyles({ variant: 'outline' })}
            >
              Réessayer
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}
