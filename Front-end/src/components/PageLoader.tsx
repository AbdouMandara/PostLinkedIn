import { Spinner } from './ui/Spinner'
import { cn } from '../lib/cn'

export interface PageLoaderProps {
  label?: string
  /** `full` occupe tout l'écran (gardiens) ; sinon zone de contenu (Suspense). */
  full?: boolean
}

/** Écran d'attente : pendant le rafraîchissement du cookie ou le lazy-load. */
export function PageLoader({ label, full = false }: PageLoaderProps) {
  return (
    <div
      role="status"
      className={cn(
        'grid place-items-center bg-canvas px-4',
        full ? 'min-h-dvh' : 'min-h-[60vh]',
      )}
    >
      <div className="flex flex-col items-center gap-3">
        <Spinner className="size-6 text-brand" />
        {label && <p className="text-sm text-ink-soft">{label}</p>}
      </div>
    </div>
  )
}
