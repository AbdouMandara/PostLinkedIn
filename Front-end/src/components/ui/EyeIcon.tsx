import { cn } from '../../lib/cn'

/** Icône œil : ouvert par défaut, barré quand archivée. */
export function EyeIcon({ archived = false }: { archived?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn(
        'size-5 stroke-current',
        archived ? 'text-error' : 'text-ink-soft',
      )}
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      {archived ? (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M18.4 2.7a10.2 10.2 0 0 1-3.3 3.3" />
        </>
      ) : (
        <circle cx="12" cy="12" r="3" />
      )}
    </svg>
  )
}
