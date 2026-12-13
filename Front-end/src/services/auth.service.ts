import { api, ensureAccessToken, setAccessToken } from '../lib/api'
import { getDeviceId, getDeviceName, getDeviceType } from '../lib/device'
import { authSessionSchema, userSchema } from '../schemas/api.schema'
import type { AuthSession, User } from '../types/api'

export interface CredentialsInput {
  email: string
  password: string
}

export interface RegisterInput {
  username: string
  email: string
  password: string
  password_confirm: string
}

/** Payload appareil commun aux connexions (l'API le relie aux tokens). */
function devicePayload() {
  return {
    device_id: getDeviceId(),
    device_name: getDeviceName(),
    device_type: getDeviceType(),
    browser: getDeviceName(),
  }
}

/** `POST /api/v1/auth/login/` → session ; le refresh part en cookie httpOnly. */
export async function login(credentials: CredentialsInput): Promise<AuthSession> {
  const { data } = await api.post<unknown>('/auth/login', {
    ...credentials,
    ...devicePayload(),
  })
  return authSessionSchema.parse(data)
}

/** `POST /api/v1/auth/register/` → nouvel utilisateur (connexion ensuite). */
export async function register(input: RegisterInput): Promise<User> {
  const { data } = await api.post<unknown>('/auth/register', input)
  return userSchema.parse(data)
}

/** `POST /api/v1/auth/oauth/google/` — jeton Google vérifié côté serveur. */
export async function loginWithGoogle(idToken: string): Promise<AuthSession> {
  const { data } = await api.post<unknown>('/auth/oauth/google', {
    id_token: idToken,
    ...devicePayload(),
  })
  return authSessionSchema.parse(data)
}

/** `POST /api/v1/auth/logout/` — révoque l'appareil et efface le cookie. */
export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout', { device_id: getDeviceId() })
  } finally {
    // L'access token meurt avec la session, même si l'appel échoue.
    setAccessToken(null)
  }
}

/** `POST /api/v1/auth/logout-all/` — révoque tous les appareils. */
export async function logoutAll(): Promise<void> {
  try {
    await api.post('/auth/logout-all', {})
  } finally {
    setAccessToken(null)
  }
}

/** `GET /api/v1/profile/` — profil de l'utilisateur connecté. */
export async function getProfile(): Promise<User> {
  const { data } = await api.get<unknown>('/profile/')
  return userSchema.parse(data)
}

/**
 * Session courante : `null` si personne n'est connecté (cookie absent ou
 * expiré), sinon le profil. Rafraîchit l'access token au besoin.
 */
export async function fetchSession(): Promise<User | null> {
  const token = await ensureAccessToken()
  if (!token) return null
  return getProfile()
}
