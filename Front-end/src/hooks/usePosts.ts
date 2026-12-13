import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createPost, generateAi, listPosts } from '../services/posts.service'
import { pageFromUrl } from '../lib/pagination'
import { queryKeys } from './queryKeys'
import type { CreatePostInput } from '../services/posts.service'

/** Posts de l'utilisateur, paginés (20 par page), du plus récent au plus ancien. */
export function usePosts() {
  return useInfiniteQuery({
    queryKey: queryKeys.posts,
    queryFn: ({ pageParam }) => listPosts(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => pageFromUrl(lastPage.next),
    staleTime: 30_000,
  })
}

export function useCreatePost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreatePostInput) => createPost(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts })
    },
  })
}

/** Génère les versions LinkedIn + X d'un post. */
export function useGenerateAi() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (postId: string) => generateAi(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts })
      queryClient.invalidateQueries({ queryKey: queryKeys.aiHistory })
    },
  })
}

/**
 * Parcours « créer puis générer » de la page de création :
 * le post est d'abord enregistré, puis ses deux versions sont produites.
 */
export function useCreateAndGenerate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (text: string) => {
      const post = await createPost({ text })
      const result = await generateAi(post.id)
      return { post, result }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts })
      queryClient.invalidateQueries({ queryKey: queryKeys.aiHistory })
    },
  })
}
