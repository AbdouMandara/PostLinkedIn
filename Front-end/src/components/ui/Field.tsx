import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface FieldProps {
  /** Identifiant partagé avec le champ (`id` de l'input + `htmlFor`). */
  id: string
  label: string
  children: ReactNode
  /** Message d'aide affiché sous le champ (masqué si `error` est présent). */
  hint?: string
  /** Message d'erreur : affiché en `role="alert"`. */
  error?: string
  className?: string
}

/** Étiquette + champ + message d'aide/erreur, liés pour les lecteurs d'écran. */
export function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-mute">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
