import type { z } from 'zod'
import type {
  aiGenerationSchema,
  aiVersionsSchema,
  authSessionSchema,
  deviceSchema,
  generateAiResultSchema,
  postSchema,
  userSchema,
} from '../schemas/api.schema'

/** Types des réponses API, dérivés des schémas Zod (source unique). */
export type User = z.infer<typeof userSchema>
export type Device = z.infer<typeof deviceSchema>
export type AuthSession = z.infer<typeof authSessionSchema>
export type Post = z.infer<typeof postSchema>
export type AIGeneration = z.infer<typeof aiGenerationSchema>
export type AiVersions = z.infer<typeof aiVersionsSchema>
export type AiGenerationResult = z.infer<typeof generateAiResultSchema>

/** Enveloppe de pagination DRF. */
export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/** Corps d'erreur DRF : `{detail}` / `{error}` ou erreurs par champ. */
export type ApiErrorBody = Record<string, string[] | string | undefined>
