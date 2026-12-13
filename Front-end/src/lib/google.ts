/* =========================================================================
   Google Identity Services (GIS) — chargement du script et rendu du bouton
   officiel de connexion.

   Aucune dépendance ajoutée : le script est injecté une seule fois, et les
   types ci-dessous ne couvrent que la fraction de l'API utilisée ici.
   ========================================================================= */

const GSI_SRC = 'https://accounts.google.com/gsi/client'

interface GoogleInitOptions {
  client_id: string
  callback: (response: { credential?: string }) => void
  auto_select?: boolean
  cancel_on_tap_outside?: boolean
}

interface GoogleButtonOptions {
  theme?: 'outline' | 'filled_black' | 'filled_blue'
  size?: 'large' | 'medium' | 'small'
  shape?: 'rectangular' | 'pill' | 'circle'
  text?: 'continue_with' | 'signin_with' | 'signup_with' | 'continue'
  width?: number
  locale?: string
}

interface GoogleAccountsId {
  initialize: (options: GoogleInitOptions) => void
  renderButton: (container: HTMLElement, options: GoogleButtonOptions) => void
}

interface GoogleApi {
  accounts?: { id?: GoogleAccountsId }
}

export interface GoogleButtonHandlers {
  /** Jeton `id_token` prêt à être envoyé à `/auth/oauth/google/`. */
  onCredential: (credential: string) => void
  /** Google n'a pas délivré de jeton (annulation, blocage…). */
  onFailure?: () => void
}

function api(): GoogleAccountsId | undefined {
  return (window as unknown as { google?: GoogleApi }).google?.accounts?.id
}

let loading: Promise<GoogleAccountsId> | null = null

/** Injecte le script GIS une seule fois et attend son chargement. */
export function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  const ready = api()
  if (ready) return Promise.resolve(ready)

  if (!loading) {
    loading = new Promise<GoogleAccountsId>((resolve, reject) => {
      const fail = () => {
        loading = null
        reject(new Error('Google Identity Services indisponible.'))
      }

      const settle = () => {
        const loaded = api()
        if (loaded) resolve(loaded)
        else fail()
      }

      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${GSI_SRC}"]`,
      )

      if (existing) {
        // Déjà en cours de chargement : on se contente d'attendre.
        existing.addEventListener('load', settle)
        existing.addEventListener('error', fail)
        return
      }

      const script = document.createElement('script')
      script.src = GSI_SRC
      script.async = true
      script.defer = true
      script.addEventListener('load', settle)
      script.addEventListener('error', fail)
      document.head.appendChild(script)
    })
  }

  return loading
}

/** Initialise GIS puis rend le bouton officiel dans `container`. */
export function renderGoogleButton(
  container: HTMLElement,
  clientId: string,
  { onCredential, onFailure }: GoogleButtonHandlers,
): void {
  const id = api()
  if (!id) throw new Error('Google Identity Services indisponible.')

  id.initialize({
    client_id: clientId,
    callback: (response) => {
      if (response.credential) onCredential(response.credential)
      else onFailure?.()
    },
  })

  id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
  })
}
