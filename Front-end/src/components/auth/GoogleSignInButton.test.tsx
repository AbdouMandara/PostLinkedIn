import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { loadGoogleIdentity, renderGoogleButton } from '../../lib/google'
import { GoogleSignInButton } from './GoogleSignInButton'

vi.mock('../../lib/google', () => ({
  loadGoogleIdentity: vi.fn(),
  renderGoogleButton: vi.fn(),
}))

const loadMock = vi.mocked(loadGoogleIdentity)
const renderMock = vi.mocked(renderGoogleButton)

const fakeApi = { initialize: vi.fn(), renderButton: vi.fn() }

beforeEach(() => {
  vi.clearAllMocks()
  loadMock.mockResolvedValue(fakeApi)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('GoogleSignInButton', () => {
  it('annonce la configuration manquante au lieu d’un bouton muet', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')

    renderWithProviders(<GoogleSignInButton onCredential={vi.fn()} />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Connexion Google indisponible : configuration manquante.',
    )
    expect(loadMock).not.toHaveBeenCalled()
    expect(renderMock).not.toHaveBeenCalled()
  })

  it('charge GIS puis rend le bouton officiel', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'cid-de-test')

    renderWithProviders(<GoogleSignInButton onCredential={vi.fn()} />)
    expect(screen.getByText('Chargement de Google…')).toBeInTheDocument()

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1))

    const [container, clientId] = renderMock.mock.calls[0]
    expect(clientId).toBe('cid-de-test')
    expect(container).toBeInstanceOf(HTMLElement)
    expect(screen.queryByText('Chargement de Google…')).not.toBeInTheDocument()
  })

  it('affiche une erreur si le script Google ne se charge pas', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'cid-de-test')
    loadMock.mockRejectedValue(new Error('réseau'))

    renderWithProviders(<GoogleSignInButton onCredential={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger Google. Réessaie plus tard.',
    )
  })

  it('transmet le jeton au handler le plus récent', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'cid-de-test')

    const first = vi.fn()
    const { rerender } = renderWithProviders(
      <GoogleSignInButton onCredential={first} />,
    )

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1))
    const handlers = renderMock.mock.calls[0][2]

    const latest = vi.fn()
    rerender(<GoogleSignInButton onCredential={latest} />)

    handlers.onCredential('jeton-google')

    expect(latest).toHaveBeenCalledWith('jeton-google')
    expect(first).not.toHaveBeenCalled()
  })
})
