import { z } from 'zod'

/* =========================================================================
   Schémas des réponses API — miroir exact des sérialiseurs Django
   (Back-end/users/serializers.py, posts/serializers.py,
    ai_generation/serializers.py). Aucune forme inventée.
   ========================================================================= */

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  connected_with_google: z.boolean(),
  connected_with_x: z.boolean(),
  connected_with_linkedin: z.boolean(),
  photo_url: z.string().url().or(z.literal("")).optional(),
  date_joined: z.string(),
})

export const deviceSchema = z.object({
  id: z.string(),
  device_id: z.string(),
  device_name: z.string(),
  device_type: z.string(),
  browser: z.string(),
  last_activity: z.string(),
  created_at: z.string(),
  is_active: z.boolean(),
})

/** `POST /auth/login/`, `/auth/oauth/google/` — le refresh est en cookie. */
export const authSessionSchema = z.object({
  user: userSchema,
  tokens: z.object({ access: z.string() }),
  device: deviceSchema,
})

export const postSchema = z.object({
  id: z.string(),
  user: userSchema,
  text: z.string(),
  url_media: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
})

/** `GET /ai/ai/` — historique des générations. */
export const aiGenerationSchema = z.object({
  id: z.string(),
  post: z.string(),
  version_x: z.string(),
  version_linkedin: z.string(),
  model_used: z.string(),
  prompt_version: z.string(),
  status: z.string(),
  error_message: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  post_details: z.string(),
  is_archived: z.boolean().optional().default(false),
})

/** `POST /posts/posts/{id}/generate_ai/` */
export const aiVersionsSchema = z.object({
  linkedin: z.string(),
  twitter: z.string(),
})

export const generateAiResultSchema = z.object({
  status: z.string(),
  message: z.string(),
  versions: aiVersionsSchema,
})

/** Pagination DRF `PageNumberPagination` (20 éléments par page). */
export const paginatedSchema = <T>(item: z.ZodType<T>) =>
  z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(item),
  })
