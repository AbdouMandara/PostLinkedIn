import { useEffect, useRef, useState } from 'react'
import { loadGoogleIdentity, renderGoogleButton } from '../../lib/google'

export interface GoogleSignInButtonProps {
  /** Reçoit le `id_token` dès que l'utilisateur a choisi son compte. */
  onCredential: (credential: string) => void
}

type LoadState = 'loading' | 'ready' | 'failed'

/**
 * Bouton de connexion Google officiel (GIS), rendu dans un conteneur.
 *
 * Sans `VITE_GOOGLE_CLIENT_ID`, ou si le script ne peut pas être chargé,
 * un message explicite remplace le bouton : jamais de bouton qui ne fait
 * rien.
 */
export function GoogleSignInButton({ onCredential }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<LoadState>('loading')

  // Le callback GIS est enregistré une fois pour toutes : on appelle toujours
  // la dernière version du handler fourni par le parent.
  const credentialRef = useRef(onCredential)
  useEffect(() => {
    credentialRef.current = onCredential
  })

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

  useEffect(() => {
    if (!clientId) return

    let cancelled = false

    loadGoogleIdentity()
      .then(() => {
        const container = containerRef.current
        if (cancelled || !container) return

        renderGoogleButton(container, clientId, {
          onCredential: (credential) => credentialRef.current(credential),
          onFailure: () => {
            if (!cancelled) setState('failed')
          },
        })
        setState('ready')
      })
      .catch(() => {
        if (!cancelled) setState('failed')
      })

    return () => {
      cancelled = true
    }
  }, [clientId])

  if (!clientId) {
    return (
      <p
        role="alert"
        className="rounded-field bg-error/10 px-3 py-2.5 text-center text-sm text-error"
      >
        Connexion Google indisponible : configuration manquante.
      </p>
    )
  }

  return (
    <div>
      <div
        ref={containerRef}
        className="flex min-h-11 items-center justify-center"
      />

      {state === 'loading' && (
        <p className="mt-2 text-center text-sm text-ink-mute">
          Chargement de Google…
        </p>
      )}

      {state === 'failed' && (
        <p
          role="alert"
          className="mt-2 rounded-field bg-error/10 px-3 py-2.5 text-center text-sm text-error"
        >
          Impossible de charger Google. Réessaie plus tard.
        </p>
      )}
    </div>
  )
}
