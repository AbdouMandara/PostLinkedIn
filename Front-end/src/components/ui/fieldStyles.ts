import { cn } from '../../lib/cn'

export interface FieldStyleOptions {
  invalid?: boolean
  className?: string
}

/**
 * Style partagé des champs de saisie (input, textarea, select…).
 * `invalid` bascule sur la couleur d'erreur de la charte.
 */
export function fieldStyles({
  invalid = false,
  className,
}: FieldStyleOptions = {}): string {
  return cn(
    'w-full rounded-field border bg-base-100 px-3.5 py-2.5 text-sm text-ink',
    'placeholder:text-ink-mute transition duration-150',
    'border-line focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10',
    invalid && 'border-error focus:border-error focus:ring-error/10',
    'disabled:cursor-not-allowed disabled:bg-surface-1 disabled:text-ink-mute',
    className,
  )
}
