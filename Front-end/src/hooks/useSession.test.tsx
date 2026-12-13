import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../types/api'
import * as authService from '../services/auth.service'
import { useSession } from './useSession'

vi.mock('../services/auth.service', () => ({
  fetchSession: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  logoutAll: vi.fn(),
  register: vi.fn(),
}))

const fetchSessionMock = vi.mocked(authService.fetchSession)

const user: User = {
  id: 'u-1',
  email: 'jane.doe@example.com',
  username: 'janedoe',
  first_name: 'Jane',
  last_name: 'Doe',
  connected_with_google: true,
  connected_with_x: false,
  connected_with_linkedin: false,
  date_joined: '2026-01-01T00:00:00Z',
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return wrapper
}

beforeEach(() => {
  fetchSessionMock.mockReset()
})

describe('useSession', () => {
  it('résout en `null` quand personne n’est connecté', async () => {
    fetchSessionMock.mockResolvedValue(null)

    const { result } = renderHook(() => useSession(), {
      wrapper: createWrapper(),
    })

    expect(result.current.isPending).toBe(true)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('renvoie le profil quand la session est valide', async () => {
    fetchSessionMock.mockResolvedValue(user)

    const { result } = renderHook(() => useSession(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.email).toBe('jane.doe@example.com')
    expect(result.current.error).toBeNull()
  })

  it('propage l’erreur si le profil est inaccessible', async () => {
    fetchSessionMock.mockRejectedValue(new Error('Serveur injoignable'))

    const { result } = renderHook(() => useSession(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(Error)
    expect(fetchSessionMock).toHaveBeenCalledTimes(1) // retry: false
  })
})
