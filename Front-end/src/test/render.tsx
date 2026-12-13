import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { User } from '../types/api'

/** Profil tel que renvoyé par `GET /api/v1/profile/`. */
export const testUser: User = {
  id: 'u-test',
  email: 'jane.doe@example.com',
  username: 'janedoe',
  first_name: 'Jane',
  last_name: 'Doe',
  connected_with_google: false,
  connected_with_x: false,
  connected_with_linkedin: false,
  date_joined: '2026-01-01T00:00:00Z',
}

/** QueryClient de test : pas de retry, cache aussitôt libéré. */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
}

export interface RenderWithProvidersOptions {
  /** URL de départ du `MemoryRouter`. */
  route?: string
  /** État de route (ex. `{ from }` posé par le gardien). */
  state?: unknown
  queryClient?: QueryClient
}

/** Rend un composant avec routeur + TanStack Query, comme en production. */
export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    state,
    queryClient = createTestQueryClient(),
  }: RenderWithProvidersOptions = {},
  options?: Omit<RenderOptions, 'wrapper'>,
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[{ pathname: route, state }]}>
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...options })
}
