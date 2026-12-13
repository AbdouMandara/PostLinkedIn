import { useInfiniteQuery } from '@tanstack/react-query'
import { listAiGenerations } from '../services/ai.service'
import { pageFromUrl } from '../lib/pagination'
import { queryKeys } from './queryKeys'

/** Historique des générations, paginé (20 par page), du plus récent. */
export function useAiHistory() {
  return useInfiniteQuery({
    queryKey: queryKeys.aiHistory,
    queryFn: ({ pageParam }) => listAiGenerations(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => pageFromUrl(lastPage.next),
    staleTime: 30_000,
  })
}
