import { cn } from '../../lib/cn'

export interface SpinnerProps {
  /** Taille de l'anneau, ex. `size-4`. */
  className?: string
  /**
   * Si fourni, le spinner devient une zone `role="status"` annoncée par les
   * lecteurs d'écran. Sans label, il est purement décoratif (`aria-hidden`).
   */
  label?: string
}

export function Spinner({ className, label }: SpinnerProps) {
  const decorative = !label

  return (
    <span
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : 'status'}
      aria-label={label}
      className={cn(
        'size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent',
        'motion-reduce:animate-none',
        className,
      )}
    />
  )
}
