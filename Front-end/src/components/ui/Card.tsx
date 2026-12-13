import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export type CardProps = HTMLAttributes<HTMLDivElement>

/**
 * Carte de surface (fond `base-100`, filet `line`, ombre douce).
 * Le padding est laissé à l'appelant (`className="p-6"`) pour rester flexible.
 */
export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-box border border-line bg-base-100 shadow-soft',
        className,
      )}
      {...props}
    />
  )
}
