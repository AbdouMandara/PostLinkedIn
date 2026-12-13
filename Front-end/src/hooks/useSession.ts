import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchSession,
  loginWithGoogle,
  logout,
  logoutAll,
} from '../services/auth.service'
import { setAccessToken } from '../lib/api'
import { queryKeys } from './queryKeys'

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

/**
 * Connexion via Google : le `id_token` est vérifié côté serveur, la réponse
 * pose l'access token en mémoire et alimente le cache de session — ce qui
 * déclenche la redirection depuis `RedirectIfAuth`.
 */
export function useGoogleLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (idToken: string) => loginWithGoogle(idToken),
    onSuccess: (data) => {
      setAccessToken(data.tokens.access)
      queryClient.setQueryData(queryKeys.session, data.user)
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
