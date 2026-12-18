import { api } from '../lib/api'
import { aiGenerationSchema, paginatedSchema } from '../schemas/api.schema'
import type { AIGeneration, Paginated } from '../types/api'

/** `GET /api/v1/ai/ai/?page=N` — historique des générations (20/page). */
export async function listAiGenerations(
  page = 1,
): Promise<Paginated<AIGeneration>> {
  const { data } = await api.get<unknown>('/ai/ai/', { params: { page } })
  return paginatedSchema(aiGenerationSchema).parse(data)
}

/** `POST /api/v1/ai/ai/{id}/archive/` — archive ou désarchive une génération. */
export async function archiveGeneration(
  id: string,
  isArchived: boolean,
): Promise<AIGeneration> {
  const { data } = await api.post<unknown>(
    `/ai/ai/${encodeURIComponent(id)}/archive/`,
    { is_archived: isArchived },
  )
  return aiGenerationSchema.parse(data)
}
