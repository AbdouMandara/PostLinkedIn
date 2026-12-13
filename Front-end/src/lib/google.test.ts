import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const GSI_SRC = 'https://accounts.google.com/gsi/client'

interface FakeApi {
  initialize: ReturnType<typeof vi.fn>
  renderButton: ReturnType<typeof vi.fn>
}

/** Installe un faux `window.google.accounts.id`. */
function installFakeApi(): FakeApi {
  const initialize = vi.fn()
  const renderButton = vi.fn()
  ;(window as unknown as { google?: unknown }).google = {
    accounts: { id: { initialize, renderButton } },
  }
  return { initialize, renderButton }
}

function scriptTag(): HTMLScriptElement | null {
  return document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`)
}

// `loading` est une promesse de module : on repart d'un module vierge
// à chaque test pour éviter les fuites d'état.
async function freshGoogle() {
  vi.resetModules()
  return await import('./google')
}

beforeEach(() => {
  delete (window as unknown as { google?: unknown }).google
  scriptTag()?.remove()
})

afterEach(() => {
  scriptTag()?.remove()
  delete (window as unknown as { google?: unknown }).google
  vi.restoreAllMocks()
})

describe('loadGoogleIdentity', () => {
  it('résout immédiatement si le script est déjà chargé', async () => {
    installFakeApi()
    const { loadGoogleIdentity } = await freshGoogle()

    await expect(loadGoogleIdentity()).resolves.toHaveProperty('renderButton')
    expect(scriptTag()).toBeNull() // aucun nouveau script
  })

  it('injecte le script puis résout à son chargement', async () => {
    const { loadGoogleIdentity } = await freshGoogle()

    const promise = loadGoogleIdentity()
    const script = scriptTag()
    expect(script).not.toBeNull()

    installFakeApi()
    script?.dispatchEvent(new Event('load'))

    await expect(promise).resolves.toHaveProperty('initialize')
  })

  it('n’injecte le script qu’une seule fois', async () => {
    const { loadGoogleIdentity } = await freshGoogle()

    const first = loadGoogleIdentity()
    const second = loadGoogleIdentity()

    expect(second).toBe(first)
    expect(document.querySelectorAll(`script[src="${GSI_SRC}"]`)).toHaveLength(1)

    installFakeApi()
    scriptTag()?.dispatchEvent(new Event('load'))
    await expect(first).resolves.toBeDefined()
  })

  it('rejette si le script ne peut pas être chargé', async () => {
    const { loadGoogleIdentity } = await freshGoogle()

    const promise = loadGoogleIdentity()
    scriptTag()?.dispatchEvent(new Event('error'))

    await expect(promise).rejects.toThrow(/Google/)
  })

  it('rejette si le script charge mais n’expose pas l’API', async () => {
    const { loadGoogleIdentity } = await freshGoogle()

    const promise = loadGoogleIdentity()
    scriptTag()?.dispatchEvent(new Event('load'))

    await expect(promise).rejects.toThrow(/Google/)
  })
})

describe('renderGoogleButton', () => {
  it('initialise GIS puis rend le bouton officiel', async () => {
    const { renderGoogleButton } = await freshGoogle()
    const { initialize, renderButton } = installFakeApi()
    const container = document.createElement('div')
    const onCredential = vi.fn()

    renderGoogleButton(container, 'client-id-1', { onCredential })

    expect(initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'client-id-1' }),
    )
    expect(renderButton).toHaveBeenCalledWith(
      container,
      expect.objectContaining({ theme: 'outline', size: 'large' }),
    )
  })

  it('transmet le jeton Google au handler', async () => {
    const { renderGoogleButton } = await freshGoogle()
    const { initialize } = installFakeApi()
    const onCredential = vi.fn()
    const onFailure = vi.fn()

    renderGoogleButton(document.createElement('div'), 'cid', {
      onCredential,
      onFailure,
    })

    const { callback } = initialize.mock.calls[0][0]
    callback({ credential: 'jeton-google' })
    expect(onCredential).toHaveBeenCalledWith('jeton-google')
    expect(onFailure).not.toHaveBeenCalled()
  })

  it('signale une réponse sans jeton', async () => {
    const { renderGoogleButton } = await freshGoogle()
    const { initialize } = installFakeApi()
    const onCredential = vi.fn()
    const onFailure = vi.fn()

    renderGoogleButton(document.createElement('div'), 'cid', {
      onCredential,
      onFailure,
    })

    initialize.mock.calls[0][0].callback({})
    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(onCredential).not.toHaveBeenCalled()
  })

  it('échoue explicitement si l’API est absente', async () => {
    const { renderGoogleButton } = await freshGoogle()

    expect(() =>
      renderGoogleButton(document.createElement('div'), 'cid', {
        onCredential: vi.fn(),
      }),
    ).toThrow(/Google/)
  })
})
