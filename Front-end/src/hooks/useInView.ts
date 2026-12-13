import { useEffect, useRef, useState } from 'react'

/**
 * Détecte l'entrée d'un élément dans le viewport (IntersectionObserver),
 * pour déclencher une animation d'apparition une seule fois.
 *
 * Sans support de l'API (navigateur ancien, jsdom), l'élément est
 * considéré comme visible : le contenu n'est jamais masqué.
 */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  // État initial paresseux : pas d'IntersectionObserver => visible d'office,
  // sans jamais passer par un setState dans un effet.
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return

    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return { ref, inView }
}
