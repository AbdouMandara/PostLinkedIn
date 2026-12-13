import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

/** Titre de page + chapô éventuel, repris par toutes les pages de l'app. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('mb-8', className)}>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
          {description}
        </p>
      )}
      {actions && <div className="mt-4">{actions}</div>}
    </header>
  )
}
