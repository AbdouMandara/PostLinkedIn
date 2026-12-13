import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../routes'
import { renderWithProviders, testUser } from '../test/render'
import * as authService from '../services/auth.service'

vi.mock('../services/auth.service', () => ({
  fetchSession: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  logoutAll: vi.fn(),
  getProfile: vi.fn(),
}))

const fetchSessionMock = vi.mocked(authService.fetchSession)
const logoutMock = vi.mocked(authService.logout)

beforeEach(() => {
  vi.clearAllMocks()
  fetchSessionMock.mockResolvedValue(testUser)
  logoutMock.mockResolvedValue(undefined)
})

describe('AppLayout', () => {
  it('marque l’onglet actif avec aria-current', async () => {
    renderWithProviders(<AppRoutes />, { route: '/app/create' })

    const active = await screen.findByRole('link', { name: 'Créer un post' })
    expect(active).toHaveAttribute('aria-current', 'page')

    expect(screen.getByRole('link', { name: 'Historique' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('déconnecte puis ramène vers /join', async () => {
    const user = userEvent.setup()

    renderWithProviders(<AppRoutes />, { route: '/app' })

    await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }))

    expect(await screen.findByRole('heading', { name: 'Rejoins-nous' })).toBeInTheDocument()
    expect(logoutMock).toHaveBeenCalledTimes(1)
  })

  it('quitte l’espace connecté même si l’appel de déconnexion échoue', async () => {
    const user = userEvent.setup()
    logoutMock.mockRejectedValue(new Error('réseau coupé'))

    renderWithProviders(<AppRoutes />, { route: '/app' })

    await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }))

    expect(await screen.findByRole('heading', { name: 'Rejoins-nous' })).toBeInTheDocument()
  })
})
