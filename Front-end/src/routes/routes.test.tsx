import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, testUser } from '../test/render'
import * as authService from '../services/auth.service'
import { AppRoutes } from './index'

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

beforeEach(() => {
  vi.clearAllMocks()
  fetchSessionMock.mockResolvedValue(null)
})

describe('routes publiques', () => {
  it('rend la landing sur /', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' })

    expect(
      await screen.findByRole('heading', {
        name: /transforme une idée/i,
      }),
    ).toBeInTheDocument()
    // Page publique : aucun rafraîchissement de session inutile.
    expect(fetchSessionMock).not.toHaveBeenCalled()
  })

  it('rend la page rejoins-nous sur /join (visiteur anonyme)', async () => {
    renderWithProviders(<AppRoutes />, { route: '/join' })

    expect(
      await screen.findByRole('heading', { name: 'Rejoins-nous' }),
    ).toBeInTheDocument()
    expect(fetchSessionMock).toHaveBeenCalledTimes(1)
  })

  it('redirige /join vers /app quand la session existe', async () => {
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, { route: '/join' })

    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument()
  })

  it('rend la page 404 sur une URL inconnue', async () => {
    renderWithProviders(<AppRoutes />, { route: '/cela-nexiste-pas' })

    expect(
      await screen.findByRole('heading', { name: 'Page introuvable' }),
    ).toBeInTheDocument()
  })
})

describe('routes privées', () => {
  it('renvoie un visiteur anonyme vers /join', async () => {
    renderWithProviders(<AppRoutes />, { route: '/app' })

    expect(
      await screen.findByRole('heading', { name: 'Rejoins-nous' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Tableau de bord' }),
    ).not.toBeInTheDocument()
  })

  it('affiche un écran d’attente pendant la résolution de la session', async () => {
    fetchSessionMock.mockReturnValue(new Promise<null>(() => {}))

    renderWithProviders(<AppRoutes />, { route: '/app' })

    expect(
      await screen.findByText('Vérification de la session…'),
    ).toBeInTheDocument()
  })

  it('rend le tableau de bord une fois connecté', async () => {
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, { route: '/app' })

    expect(
      await screen.findByRole('heading', { name: 'Tableau de bord' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Navigation principale' }),
    ).toBeInTheDocument()
  })

  it.each([
    ['/app/create', 'Créer un post'],
    ['/app/history', 'Historique'],
  ])('rend %s pour un utilisateur connecté', async (route, title) => {
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, { route })

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
  })

  it('rend la 404 dans l’espace connecté sans perdre la navigation', async () => {
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, { route: '/app/inconnu' })

    expect(
      await screen.findByRole('heading', { name: 'Page introuvable' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Navigation principale' }),
    ).toBeInTheDocument()
  })

  it('navigue entre les onglets', async () => {
    const user = userEvent.setup()
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, { route: '/app' })

    const nav = await screen.findByRole('navigation', {
      name: 'Navigation principale',
    })
    await user.click(within(nav).getByRole('link', { name: 'Historique' }))

    expect(
      await screen.findByRole('heading', { name: 'Historique' }),
    ).toBeInTheDocument()
  })
})
