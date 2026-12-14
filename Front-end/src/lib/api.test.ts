import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  api,
  getErrorMessage,
  getFieldErrors,
  onUnauthenticated,
  setAccessToken,
} from './api'

type Route = {
  method: string
  url: string
  status: number
  data?: unknown
}

/** Remplace l'adaptateur d'axios par un jeu de routes en mémoire. */
function useRoutes(routes: Route[]) {
  const calls: Array<{ method: string; url: string; auth?: string }> = []

  api.defaults.adapter = async (
    config: InternalAxiosRequestConfig,
  ): Promise<AxiosResponse> => {
    const method = (config.method ?? 'get').toUpperCase()
    const url = config.url ?? ''
    calls.push({
      method,
      url,
      auth: config.headers?.Authorization as string | undefined,
    })

    const route = routes.find((r) => r.method === method && r.url === url)
    const status = route?.status ?? 404
    const data = route?.data ?? { detail: 'Not found.' }

    const response: AxiosResponse = {
      data,
      status,
      statusText: status >= 400 ? 'Error' : 'OK',
      headers: {},
      config,
    }

    if (status >= 400) {
      throw new AxiosError(
        `Request failed with status code ${status}`,
        status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
        config,
        {},
        response,
      )
    }
    return response
  }

  return calls
}

const originalAdapter = api.defaults.adapter

beforeEach(() => {
  setAccessToken(null)
})

afterEach(() => {
  api.defaults.adapter = originalAdapter
  vi.restoreAllMocks()
})

describe('en-tête Authorization', () => {
  it('joint l’access token à la requête', async () => {
    const calls = useRoutes([
      { method: 'GET', url: '/profile/', status: 200, data: { id: '1' } },
    ])
    setAccessToken('access-1')

    await api.get('/profile/')

    expect(calls[0].auth).toBe('Bearer access-1')
  })

  it('n’envoie aucun en-tête sans token', async () => {
    const calls = useRoutes([
      { method: 'POST', url: '/auth/login/', status: 200, data: {} },
    ])

    await api.post('/auth/login/', {})

    expect(calls[0].auth).toBeUndefined()
  })
})

describe('rafraîchissement sur 401', () => {
  it('rafraîchit puis rejoue la requête avec le nouveau token', async () => {
    let protectedCalls = 0
    api.defaults.adapter = async (config) => {
      const url = config.url ?? ''
      const method = (config.method ?? 'get').toUpperCase()

      if (method === 'POST' && url === '/auth/refresh/') {
        return {
          data: { access: 'access-2' },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        }
      }

      if (method === 'GET' && url === '/posts/posts/') {
        protectedCalls += 1
        const status = protectedCalls === 1 ? 401 : 200
        const response: AxiosResponse = {
          data: status === 200 ? { count: 0 } : { detail: 'Expired.' },
          status,
          statusText: status === 200 ? 'OK' : 'Error',
          headers: {},
          config,
        }
        if (status >= 400) {
          throw new AxiosError('expired', 'ERR_BAD_REQUEST', config, {}, response)
        }
        return response
      }

      throw new AxiosError('unexpected', 'ERR_BAD_REQUEST', config)
    }

    setAccessToken('access-1')

    const { data } = await api.get<{ count: number }>('/posts/posts/')

    expect(data.count).toBe(0)
    expect(protectedCalls).toBe(2)
  })

  it('ne rafraîchit pas sur un 401 d’une route d’authentification', async () => {
    const calls = useRoutes([
      { method: 'POST', url: '/auth/login/', status: 401, data: { detail: 'Bad.' } },
      { method: 'POST', url: '/auth/refresh/', status: 200, data: { access: 'x' } },
    ])

    await expect(api.post('/auth/login/', {})).rejects.toThrow()

    expect(calls.map((c) => c.url)).toEqual(['/auth/login/'])
  })

  it('notifie la perte de session quand le refresh échoue', async () => {
    const listener = vi.fn()
    const unsubscribe = onUnauthenticated(listener)

    api.defaults.adapter = async (config) => {
      const url = config.url ?? ''
      const status = url === '/auth/refresh/' ? 401 : 401
      const response: AxiosResponse = {
        data: { detail: 'nope' },
        status,
        statusText: 'Error',
        headers: {},
        config,
      }
      throw new AxiosError('expired', 'ERR_BAD_REQUEST', config, {}, response)
    }

    setAccessToken('access-1')
    await expect(api.get('/profile/')).rejects.toThrow()

    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('ne notifie pas quand on n’avait aucun token', async () => {
    const listener = vi.fn()
    const unsubscribe = onUnauthenticated(listener)

    useRoutes([
      { method: 'POST', url: '/auth/refresh/', status: 400, data: {} },
      { method: 'GET', url: '/posts/posts/', status: 401, data: {} },
    ])

    // Aucun token : le 401 est une réponse d'API normale, pas une perte de session.
    await expect(api.get('/posts/posts/')).rejects.toThrow()

    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })
})

describe('getErrorMessage', () => {
  it('lit `detail` (DRF)', () => {
    const error = new AxiosError(
      'x',
      'ERR_BAD_REQUEST',
      {} as InternalAxiosRequestConfig,
      {},
      { data: { detail: 'Token révoqué.' } } as AxiosResponse,
    )
    expect(getErrorMessage(error)).toBe('Token révoqué.')
  })

  it('lit `error` (endpoints custom)', () => {
    const error = new AxiosError(
      'x',
      'ERR_BAD_REQUEST',
      {} as InternalAxiosRequestConfig,
      {},
      { data: { error: 'Refresh token requis.' } } as AxiosResponse,
    )
    expect(getErrorMessage(error)).toBe('Refresh token requis.')
  })

  it('remonte la première erreur de champ', () => {
    const error = new AxiosError(
      'x',
      'ERR_BAD_REQUEST',
      {} as InternalAxiosRequestConfig,
      {},
      { data: { password: ['Ce champ est requis.'] } } as AxiosResponse,
    )
    expect(getErrorMessage(error)).toBe('Ce champ est requis.')
  })

  it('distingue un délai dépassé d’une coupure réseau', () => {
    const timeout = new AxiosError('timeout', 'ECONNABORTED')
    expect(getErrorMessage(timeout)).toBe('Délai dépassé, réessaie.')

    const offline = new AxiosError('network', 'ERR_NETWORK')
    expect(getErrorMessage(offline)).toBe('Impossible de joindre le serveur.')
  })

  it('retourne le texte de repli pour une erreur inconnue', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('Une erreur est survenue.')
    expect(getErrorMessage(new Error('boom'), 'Réessaie.')).toBe('Réessaie.')
  })
})

describe('getFieldErrors', () => {
  it('mappe les erreurs de champs pour React Hook Form', () => {
    const error = new AxiosError(
      'x',
      'ERR_BAD_REQUEST',
      {} as InternalAxiosRequestConfig,
      {},
      {
        data: {
          email: ['Adresse e-mail invalide.'],
          username: 'Déjà pris.',
          detail: 'Non pertinent.',
        },
      } as AxiosResponse,
    )

    expect(getFieldErrors(error)).toEqual({
      email: 'Adresse e-mail invalide.',
      username: 'Déjà pris.',
      detail: 'Non pertinent.',
    })
  })

  it('renvoie un objet vide hors Axios', () => {
    expect(getFieldErrors(new Error('boom'))).toEqual({})
  })
})
