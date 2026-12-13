import { AxiosError } from 'axios'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../routes'
import { renderWithProviders, testUser } from '../test/render'
import * as authService from '../services/auth.service'

vi.mock('../services/auth.service', () => ({
  fetchSession: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  logoutAll: vi.fn(),
  getProfile: vi.fn(),
}))

// Le bouton officiel GIS n'existe pas dans jsdom : on le remplace par un
// bouton qui déclenche exactement le même callback.
vi.mock('../components/auth/GoogleSignInButton', () => ({
  GoogleSignInButton: ({
    onCredential,
  }: {
    onCredential: (credential: string) => void
  }) => (
    <button type="button" onClick={() => onCredential('jeton-google')}>
      Continuer avec Google
    </button>
  ),
}))

const fetchSessionMock = vi.mocked(authService.fetchSession)
const loginWithGoogleMock = vi.mocked(authService.loginWithGoogle)

function apiError(message: string) {
  return new AxiosError(
    message,
    'ERR_BAD_REQUEST',
    {} as never,
    {} as never,
    { data: { error: message } } as never,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  fetchSessionMock.mockResolvedValue(null)
})

describe('JoinPage', () => {
  it('présente la connexion Google', async () => {
    renderWithProviders(<AppRoutes />, { route: '/join' })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rejoins-nous' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continuer avec Google' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /retour à l'accueil/i })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('masque le CTA d’en-tête, inutile sur la page elle-même', async () => {
    renderWithProviders(<AppRoutes />, { route: '/join' })

    await screen.findByRole('heading', { name: 'Rejoins-nous' })
    expect(
      screen.queryAllByRole('link', { name: /rejoins-nous/i }),
    ).toHaveLength(0)
  })

  it('envoie le jeton à l’API puis bascule vers l’espace connecté', async () => {
    const user = userEvent.setup()
    loginWithGoogleMock.mockResolvedValue({
      user: testUser,
      tokens: { access: 'access-1' },
      device: {
        id: 'd-1',
        device_id: 'device-1',
        device_name: 'Chrome',
        device_type: 'web',
        browser: 'Chrome',
        last_activity: '',
        created_at: '',
        is_active: true,
      },
    })

    renderWithProviders(<AppRoutes />, { route: '/join' })

    await user.click(
      await screen.findByRole('button', { name: 'Continuer avec Google' }),
    )

    expect(loginWithGoogleMock).toHaveBeenCalledWith('jeton-google')
    expect(await screen.findByRole('heading', { name: 'Tableau de bord' })).toBeInTheDocument()
  })

  it('affiche l’erreur renvoyée par le serveur', async () => {
    const user = userEvent.setup()
    loginWithGoogleMock.mockRejectedValue(apiError('Jeton Google invalide.'))

    renderWithProviders(<AppRoutes />, { route: '/join' })

    await user.click(
      await screen.findByRole('button', { name: 'Continuer avec Google' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Jeton Google invalide.',
    )
    expect(
      screen.getByRole('heading', { name: 'Rejoins-nous' }),
    ).toBeInTheDocument()
  })

  it('reste sur /join tant que la session n’est pas résolue', async () => {
    fetchSessionMock.mockReturnValue(new Promise(() => {}))

    renderWithProviders(<AppRoutes />, { route: '/join' })

    expect(
      await screen.findByText('Vérification de la session…'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Rejoins-nous' }),
    ).not.toBeInTheDocument()
  })

  it('reprend la destination d’origine après connexion', async () => {
    const user = userEvent.setup()
    fetchSessionMock.mockResolvedValue(null)
    loginWithGoogleMock.mockResolvedValue({
      user: testUser,
      tokens: { access: 'access-1' },
      device: {
        id: 'd-1',
        device_id: 'device-1',
        device_name: 'Chrome',
        device_type: 'web',
        browser: 'Chrome',
        last_activity: '',
        created_at: '',
        is_active: true,
      },
    })

    // Anonyme sur une page privée : le gardien renvoie vers /join en
    // mémorisant la destination.
    renderWithProviders(<AppRoutes />, { route: '/app/history' })
    expect(
      await screen.findByRole('heading', { name: 'Rejoins-nous' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Continuer avec Google' }),
    )

    expect(loginWithGoogleMock).toHaveBeenCalledWith('jeton-google')
    expect(
      await screen.findByRole('heading', { name: 'Historique' }),
    ).toBeInTheDocument()
  })

  it('renvoie déjà connecté vers la destination mémorisée', async () => {
    fetchSessionMock.mockResolvedValue(testUser)

    renderWithProviders(<AppRoutes />, {
      route: '/join',
      state: { from: '/app/history' },
    })

    expect(
      await screen.findByRole('heading', { name: 'Historique' }),
    ).toBeInTheDocument()
    expect(loginWithGoogleMock).not.toHaveBeenCalled()
  })
})
