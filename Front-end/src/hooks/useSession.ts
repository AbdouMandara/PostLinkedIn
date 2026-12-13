import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchSession,
  login,
  logout,
  logoutAll,
  register,
} from '../services/auth.service'
import { setAccessToken } from '../lib/api'
import { queryKeys } from './queryKeys'
import type { CredentialsInput, RegisterInput } from '../services/auth.service'

/**
 * Session courante : `loading` pendant le rafraîchissement du cookie,
 * `null` si l'utilisateur n'est pas connecté, sinon son profil.
 */
export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: fetchSession,
    staleTime: 60_000,
    // Un 401 ici signifie « pas connecté », pas « bug réseau ».
    retry: false,
  })
}

/** `true` tant que la session n'est pas résolue (cookie à rafraîchir). */
export function useAuthReady() {
  const session = useSession()
  return !session.isPending
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CredentialsInput) => login(values),
    onSuccess: (data) => {
      setAccessToken(data.tokens.access)
      queryClient.setQueryData(queryKeys.session, data.user)
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: RegisterInput) => register(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.session })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => logout(),
    onSettled: () => {
      queryClient.setQueryData(queryKeys.session, null)
      // Les données privées ne doivent pas survivre à la session.
      queryClient.removeQueries({ queryKey: queryKeys.posts })
      queryClient.removeQueries({ queryKey: queryKeys.aiHistory })
    },
  })
}

export function useLogoutAll() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => logoutAll(),
    onSettled: () => {
      queryClient.setQueryData(queryKeys.session, null)
      queryClient.removeQueries({ queryKey: queryKeys.posts })
      queryClient.removeQueries({ queryKey: queryKeys.aiHistory })
    },
  })
}
