import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as authService from './services/auth.service'

vi.mock('./services/auth.service', () => ({
  fetchSession: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  logoutAll: vi.fn(),
  getProfile: vi.fn(),
}))

// Test de fumée : la chaîne Vitest + jsdom + RTL + React 19 + Routeur.
describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(authService.fetchSession).mockResolvedValue(null)
    window.history.replaceState({}, '', '/')
  })

  it('se monte et rend la page d’accueil', async () => {
    const { container } = render(<App />)

    expect(container).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: /transforme une idée/i }),
    ).toBeInTheDocument()
  })
})
