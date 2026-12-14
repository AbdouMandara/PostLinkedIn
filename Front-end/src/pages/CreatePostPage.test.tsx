import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateAndGenerate } from '../hooks/usePosts'
import { generateAi } from '../services/posts.service'
import { renderWithProviders } from '../test/render'
import CreatePostPage from './CreatePostPage'

vi.mock('../hooks/usePosts', () => ({ useCreateAndGenerate: vi.fn() }))
vi.mock('../services/posts.service', () => ({
  generateAi: vi.fn(),
}))

const createMock = vi.mocked(useCreateAndGenerate)
const generateAiMock = vi.mocked(generateAi)

const versions = {
  linkedin: 'Version LinkedIn prête à coller.',
  twitter: 'Version X prête à coller.',
}

const generationResult = {
  status: 'success',
  message: 'Génération IA terminée.',
  versions,
}

interface CreateStub {
  mutate: ReturnType<typeof vi.fn>
  isPending?: boolean
  isError?: boolean
  error?: unknown
}

/** Renvoie un double de `useCreateAndGenerate` pilotable depuis les tests. */
function stubCreate({ mutate, isPending, isError, error }: CreateStub) {
  createMock.mockReturnValue({
    mutate,
    isPending: isPending ?? false,
    isError: isError ?? false,
    error: error ?? null,
  } as unknown as ReturnType<typeof useCreateAndGenerate>)
}

/** `mutate` qui enchaîne immédiatement le succès, comme le ferait le hook. */
function mutateSuccess() {
  return vi.fn((_text: string, options?: { onSuccess?: (data: unknown) => void }) => {
    options?.onSuccess?.({ post: { id: 'p-1' }, result: generationResult })
  })
}

function stubClipboard() {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
  return writeText
}

beforeEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
  stubCreate({ mutate: vi.fn() })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('CreatePostPage', () => {
  it('présente le champ d’idée et le bouton de génération', () => {
    renderWithProviders(<CreatePostPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Créer un post' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Ton idée')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    ).toBeInTheDocument()
    expect(screen.getByText('0 / 5000 caractères')).toBeInTheDocument()
    expect(screen.getByText(/rien n’est publié à ta place/i)).toBeInTheDocument()
  })

  it('refuse une idée vide sans appeler l’API', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    stubCreate({ mutate })

    renderWithProviders(<CreatePostPage />)

    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Écris ton idée avant de générer.')
    expect(mutate).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Ton idée')).toHaveFocus()
  })

  it('compte les caractères au fil de la frappe', async () => {
    const user = userEvent.setup()

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'abc')

    expect(screen.getByText('3 / 5000 caractères')).toBeInTheDocument()
  })

  it('envoie l’idée saisie à l’API', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    stubCreate({ mutate })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), '  Mon idée  ')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    await waitFor(() =>
      expect(mutate).toHaveBeenCalledWith(
        'Mon idée',
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      ),
    )
  })

  it('affiche les deux blocs à copier-coller après génération', async () => {
    const user = userEvent.setup()
    stubCreate({ mutate: mutateSuccess() })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Mon idée de post')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Tes deux versions sont prêtes',
      }),
    ).toBeInTheDocument()

    expect(screen.getByText('Mon idée de post')).toBeInTheDocument()
    expect(screen.getByText(versions.linkedin)).toBeInTheDocument()
    expect(screen.getByText(versions.twitter)).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Écrire une autre idée' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /voir l’historique/i }),
    ).toHaveAttribute('href', '/app/history')
    // Le formulaire n'est plus à l'écran.
    expect(screen.queryByLabelText('Ton idée')).not.toBeInTheDocument()
  })

  it('met le focus sur le résultat affiché', async () => {
    const user = userEvent.setup()
    stubCreate({ mutate: mutateSuccess() })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Mon idée')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Tes deux versions sont prêtes',
      }),
    ).toHaveFocus()
  })

  it('copie la version demandée dans le presse-papiers', async () => {
    const user = userEvent.setup()
    const writeText = stubClipboard()
    stubCreate({ mutate: mutateSuccess() })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Mon idée')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    const [linkedinBlock, xBlock] = screen.getAllByRole('group')

    await user.click(within(linkedinBlock).getByRole('button', { name: /copier/i }))

    expect(await within(linkedinBlock).findByRole('button', {
      name: /copié/i,
    })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(versions.linkedin)
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(
      within(xBlock).getByRole('button', { name: /copier/i }),
    ).toBeInTheDocument()
  })

  it('revient au formulaire vierge pour une autre idée', async () => {
    const user = userEvent.setup()
    stubCreate({ mutate: mutateSuccess() })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Première idée')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    await user.click(
      await screen.findByRole('button', { name: 'Écrire une autre idée' }),
    )

    const textarea = screen.getByLabelText('Ton idée')
    expect(textarea).toHaveValue('')
    expect(textarea).toHaveFocus()
    expect(screen.getByText('0 / 5000 caractères')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Tes deux versions sont prêtes' }),
    ).not.toBeInTheDocument()
  })

  it('explique l’échec de génération sans perdre le texte', async () => {
    const user = userEvent.setup()
    stubCreate({
      mutate: vi.fn(),
      isError: true,
      error: new Error('réseau'),
    })

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Mon idée')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Une erreur est survenue.',
    )
    expect(screen.getByLabelText('Ton idée')).toHaveValue('Mon idée')
    expect(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    ).toBeEnabled()
  })

  it('annonce l’attente pendant la génération', () => {
    stubCreate({ mutate: vi.fn(), isPending: true })

    renderWithProviders(<CreatePostPage />)

    const button = screen.getByRole('button', { name: 'Génération…' })
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
  })

  it('garde le post créé et propose un retry quand la génération échoue', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn((_text: string, options?: { onSuccess?: (data: unknown) => void }) => {
      options?.onSuccess?.({
        post: { id: 'p-1' },
        result: null,
        generationError: new Error('Échec génération'),
      })
    })
    stubCreate({ mutate })
    generateAiMock.mockResolvedValue(generationResult)

    renderWithProviders(<CreatePostPage />)

    await user.type(screen.getByLabelText('Ton idée'), 'Mon idée de post')
    await user.click(
      screen.getByRole('button', { name: 'Générer les deux versions' }),
    )

    // Le post est créé mais la génération a échoué : on voit l'idée + erreur + retry
    expect(
      await screen.findByRole('heading', { name: "L'idée est enregistrée" }),
    ).toBeInTheDocument()
    expect(screen.getByText('Mon idée de post')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /réessayer la génération/i }),
    ).toBeInTheDocument()
    expect(screen.queryByText(versions.linkedin)).not.toBeInTheDocument()

    // Le retry régénère et affiche les deux versions
    await user.click(
      screen.getByRole('button', { name: /réessayer la génération/i }),
    )

    expect(generateAiMock).toHaveBeenCalledWith('p-1')
    expect(
      await screen.findByRole('heading', { name: 'Tes deux versions sont prêtes' }),
    ).toBeInTheDocument()
    expect(screen.getByText(versions.linkedin)).toBeInTheDocument()
    expect(screen.getByText(versions.twitter)).toBeInTheDocument()
  })
})
