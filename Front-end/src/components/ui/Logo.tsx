import { cn } from '../../lib/cn'

/**
 * Marque PostBridge : deux points reliés par un trait (« de l'idée à la
 * publication »), en blanc sur carré arrondi de la couleur primaire.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-8 place-items-center rounded-[0.6rem] bg-primary text-primary-content shadow-soft',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="5.5" cy="12" r="2.5" fill="currentColor" />
        <path
          d="M8.5 12h7"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="18.5" cy="12" r="2.5" fill="currentColor" />
      </svg>
    </span>
  )
}

export interface LogoProps {
  className?: string
  /** Masque le nom de marque (icône seule), ex. en mobile serré. */
  withText?: boolean
}

export function Logo({ className, withText = true }: LogoProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-2.5', className)}
      aria-label={withText ? undefined : 'PostBridge'}
    >
      <BrandMark />
      {withText && (
        <span className="font-display text-lg font-semibold tracking-tight text-ink">
          Post<span className="text-brand-light">Bridge</span>
        </span>
      )}
    </span>
  )
}
