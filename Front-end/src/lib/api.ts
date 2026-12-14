import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { ApiErrorBody } from '../types/api'

/** Base URL : même origine via le proxy Vite en dev, même domaine en prod. */
export const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

/* -------------------------------------------------------------------------
   Access token : en mémoire uniquement (il vit 15 minutes). Le refresh
   token, lui, est un cookie httpOnly que le JS ne voit jamais.
   ------------------------------------------------------------------------- */

let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

/* Émis quand la session est définitivement perdue (refresh refusé). */
type Listener = () => void
const unauthenticatedListeners = new Set<Listener>()

export function onUnauthenticated(listener: Listener): () => void {
  unauthenticatedListeners.add(listener)
  return () => {
    unauthenticatedListeners.delete(listener)
  }
}

function notifyUnauthenticated(): void {
  unauthenticatedListeners.forEach((listener) => listener())
}

/* ------------------------------------------------------------------------- */

export const api = axios.create({
  baseURL: API_URL,
  // Cookie httpOnly envoyé même en cross-origin (jamais en dev : proxy).
  withCredentials: true,
  timeout: 20_000,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

/** Endpoints où un 401 est une réponse métier (mauvais mot de passe…). */
const AUTH_PATHS = [
  '/auth/login/',
  '/auth/register/',
  '/auth/refresh/',
  '/auth/oauth/google/',
  '/auth/logout/',
]

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

/** Une seule requête de rafraîchissement à la fois, partagée par les 401. */
let refreshPromise: Promise<string | null> | null = null

function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<{ access: string }>('/auth/refresh/', {})
      .then((response) => {
        const token = response.data?.access ?? null
        setAccessToken(token)
        return token
      })
      .catch(() => {
        // Cookie absent ou expiré : pas de session, sans boucle infinie.
        setAccessToken(null)
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

/** Renvoie un access token valide, en rafraîchissant au besoin. */
export async function ensureAccessToken(): Promise<string | null> {
  if (accessToken) return accessToken
  return refreshAccessToken()
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    const isAuthPath = AUTH_PATHS.some((path) => config?.url?.includes(path))

    if (error.response?.status === 401 && config && !config._retried && !isAuthPath) {
      config._retried = true
      // Une session existait-elle avant ce 401 ? Si non, on est un simple
      // visiteur anonyme : rien à « perdre », donc pas de notification.
      const hadSession = accessToken !== null
      const token = await refreshAccessToken()
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
        return api.request(config)
      }
      if (hadSession) notifyUnauthenticated()
    }

    return Promise.reject(error)
  },
)

/* -------------------------------------------------------------------------
   Lecture des erreurs DRF : `{detail}` / `{error}` ou erreurs par champ.
   ------------------------------------------------------------------------- */

function getErrorBody(error: unknown): ApiErrorBody | undefined {
  if (!axios.isAxiosError(error)) return undefined
  const data = error.response?.data
  return data && typeof data === 'object' ? (data as ApiErrorBody) : undefined
}

/** Message lisible à afficher à l'utilisateur. */
export function getErrorMessage(
  error: unknown,
  fallback = 'Une erreur est survenue.',
): string {
  const body = getErrorBody(error)

  if (typeof body?.error === 'string') return body.error
  if (typeof body?.detail === 'string') return body.detail

  const fieldError = Object.values(body ?? {}).find(
    (value) => Array.isArray(value) && typeof value[0] === 'string',
  )
  if (fieldError) return fieldError[0]

  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'Délai dépassé, réessaie.'
    if (!error.response) return 'Impossible de joindre le serveur.'
  }

  return fallback
}

/** Erreurs par champ, pour les mappper dans React Hook Form. */
export function getFieldErrors(error: unknown): Record<string, string> {
  const body = getErrorBody(error)
  if (!body) return {}

  const fields: Record<string, string> = {}
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === 'string') fields[key] = value
    else if (Array.isArray(value) && typeof value[0] === 'string') fields[key] = value[0]
  }
  return fields
}
