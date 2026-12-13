import { api } from '../lib/api'
import {
  generateAiResultSchema,
  paginatedSchema,
  postSchema,
} from '../schemas/api.schema'
import type { AiGenerationResult, Paginated, Post } from '../types/api'

/** `GET /api/v1/posts/posts/?page=N` — posts de l'utilisateur (20/page). */
export async function listPosts(page = 1): Promise<Paginated<Post>> {
  const { data } = await api.get<unknown>('/posts/posts/', { params: { page } })
  return paginatedSchema(postSchema).parse(data)
}

export interface CreatePostInput {
  text: string
  url_media?: string
}

/** `POST /api/v1/posts/posts/` — crée un post rattaché à l'utilisateur. */
export async function createPost(input: CreatePostInput): Promise<Post> {
  const { data } = await api.post<unknown>('/posts/posts/', input)
  return postSchema.parse(data)
}

/** `POST /api/v1/posts/posts/{id}/generate_ai/` — versions LinkedIn + X. */
export async function generateAi(postId: string): Promise<AiGenerationResult> {
  const { data } = await api.post<unknown>(
    `/posts/posts/${encodeURIComponent(postId)}/generate_ai/`,
  )
  return generateAiResultSchema.parse(data)
}
