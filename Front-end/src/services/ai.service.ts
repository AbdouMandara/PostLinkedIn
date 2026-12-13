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
