import type { ReactNode } from 'react'
import { useInView } from '../hooks/useInView'
import { cn } from '../lib/cn'

export interface RevealProps {
  children: ReactNode
  className?: string
  /** Décalage d'apparition en ms (cascade visuelle). */
  delay?: number
}

/**
 * Apparition douce au défilement : fondu + léger glissement, joué une fois.
 *
 * Le bloc reste lisible sans JavaScript et sans IntersectionObserver, et la
 * règle `prefers-reduced-motion` d'index.css neutralise durée et délai.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className={cn(className)}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : 'translateY(1rem)',
        transition:
          'opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
        transitionDelay: delay > 0 ? `${delay}ms` : undefined,
      }}
    >
      {children}
    </div>
  )
}
