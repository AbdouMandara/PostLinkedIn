import { useCallback, useEffect, useRef, useState } from 'react'

export interface CopyToClipboard {
  /** Id du bloc copié avec succès, réinitialisé après `resetMs`. */
  copiedId: string | null
  /** Id du bloc dont la copie a échoué (même durée). */
  failedId: string | null
  /** Copie `text` et pose le retour visuel sur le bloc `id`. */
  copy: (id: string, text: string) => Promise<boolean>
}

/** Repli pour les navigateurs sans Clipboard API (ou contexte non sécurisé). */
function legacyCopy(text: string): boolean {
  try {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    const copied = document.execCommand?.('copy') ?? false
    field.remove()
    return copied
  } catch {
    return false
  }
}

async function writeToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Refus ou contexte non sécurisé : on tente le repli ci-dessous.
    }
  }
  return legacyCopy(text)
}

/**
 * Copie presse-papiers avec retour visuel temporaire.
 *
 * Chaque bloc identifie sa copie (`linkedin`, `twitter`…) pour que deux
 * boutons puissent vivre indépendamment sur la même page.
 */
export function useCopyToClipboard(resetMs = 2000): CopyToClipboard {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [failedId, setFailedId] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback(
    async (id: string, text: string) => {
      const copied = await writeToClipboard(text)

      setCopiedId(copied ? id : null)
      setFailedId(copied ? null : id)

      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        setCopiedId(null)
        setFailedId(null)
        timer.current = null
      }, resetMs)

      return copied
    },
    [resetMs],
  )

  return { copiedId, failedId, copy }
}
