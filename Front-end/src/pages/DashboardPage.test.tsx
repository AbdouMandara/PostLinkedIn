import { AxiosError } from 'axios'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAiHistory } from '../hooks/useAiHistory'
import { usePosts } from '../hooks/usePosts'
import { renderWithProviders, testUser } from '../test/render'
import type { AIGeneration, Post } from '../types/api'
import DashboardPage from './DashboardPage'

vi.mock('../hooks/usePosts', () => ({ usePosts: vi.fn() }))
vi.mock('../hooks/useAiHistory', () => ({ useAiHistory: vi.fn() }))

const postsMock = vi.mocked(usePosts)
const historyMock = vi.mocked(useAiHistory)

function makePost(index: number): Post {
  const created = `2026-12-0${(index % 9) + 1}T10:00:00Z`
  return {
    id: `p-${index}`,
    user: testUser,
    text: `Idée de post numéro ${index}`,
    url_media: '',
    created_at: created,
    updated_at: created,
  }
}

function makeGeneration(index: number): AIGeneration {
  const created = `2026-12-0${(index % 9) + 1}T11:00:00Z`
  return {
    id: `g-${index}`,
    post: `p-${index}`,
    version_x: `Version X ${index}`,
    version_linkedin: `Version LinkedIn ${index}`,
    model_used: 'simulated',
    prompt_version: 'v1',
    status: index % 2 === 0 ? 'SUCCESS' : 'FAILED',
    error_message: '',
    created_at: created,
    updated_at: created,
    post_details: `Idée de post numéro ${index}`,
    is_archived: false,
  }
}

/** Réponse minimale d'une query paginée, telle que l'utilise la page. */
function pageResult(
  count: number,
  results: unknown[],
  extra: { isPending?: boolean; error?: unknown } = {},
) {
  return {
    isPending: extra.isPending ?? false,
    isError: Boolean(extra.error),
    error: extra.error ?? null,
    data: {
      pages: [{ count, next: null, previous: null, results }],
      pageParams: [1],
    },
    refetch: vi.fn(),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('DashboardPage', () => {
  it('affiche un chargement tant que les listes ne sont pas résolues', () => {
    postsMock.mockReturnValue(
      pageResult(0, [], { isPending: true }) as unknown as ReturnType<
        typeof usePosts
      >,
    )
    historyMock.mockReturnValue(
      pageResult(0, [], { isPending: true }) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<DashboardPage />)

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Chargement du tableau de bord…')).toBeInTheDocument()
    expect(screen.queryByText('Posts écrits')).not.toBeInTheDocument()
  })

  it('présente les deux compteurs issus du count des listes', () => {
    postsMock.mockReturnValue(
      pageResult(12, [makePost(1)]) as unknown as ReturnType<typeof usePosts>,
    )
    historyMock.mockReturnValue(
      pageResult(3, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<DashboardPage />)

    const stats = screen.getByRole('region', { name: 'Statistiques' })
    expect(within(stats).getByText('Posts écrits')).toBeInTheDocument()
    expect(within(stats).getByText('12')).toBeInTheDocument()
    expect(within(stats).getByText('Versions générées')).toBeInTheDocument()
    expect(within(stats).getByText('3')).toBeInTheDocument()
    expect(screen.getByText('12 au total')).toBeInTheDocument()
  })

  it('liste les 5 derniers posts et les 3 dernières générations', () => {
    // L'API renvoie du plus récent au plus ancien.
    postsMock.mockReturnValue(
      pageResult(
        9,
        Array.from({ length: 9 }, (_, i) => makePost(9 - i)),
      ) as unknown as ReturnType<typeof usePosts>,
    )
    historyMock.mockReturnValue(
      pageResult(
        7,
        Array.from({ length: 7 }, (_, i) => makeGeneration(7 - i)),
      ) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<DashboardPage />)

    const [postsList, generationsList] = screen.getAllByRole('list')

    expect(within(postsList).getAllByRole('listitem')).toHaveLength(5)
    expect(within(postsList).getByText('Idée de post numéro 9')).toBeInTheDocument()
    expect(
      within(postsList).queryByText('Idée de post numéro 4'),
    ).not.toBeInTheDocument()

    expect(within(generationsList).getAllByRole('listitem')).toHaveLength(3)
    expect(within(generationsList).getByText('Succès')).toBeInTheDocument()
    expect(within(generationsList).getAllByText('Échec')).toHaveLength(2)
  })

  it('propose l’historique depuis l’aperçu des générations', () => {
    postsMock.mockReturnValue(
      pageResult(1, [makePost(1)]) as unknown as ReturnType<typeof usePosts>,
    )
    historyMock.mockReturnValue(
      pageResult(1, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<DashboardPage />)

    expect(
      screen.getByRole('link', { name: /voir l’historique/i }),
    ).toHaveAttribute('href', '/app/history')
  })

  it('invite à créer un post quand le compte est neuf', () => {
    postsMock.mockReturnValue(
      pageResult(0, []) as unknown as ReturnType<typeof usePosts>,
    )
    historyMock.mockReturnValue(
      pageResult(0, []) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<DashboardPage />)

    expect(
      screen.getByRole('heading', { name: 'Aucun post pour l’instant' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /créer un post/i })).toHaveAttribute(
      'href',
      '/app/create',
    )
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    // Les compteurs restent visibles, à zéro.
    expect(screen.getAllByText('0')).toHaveLength(2)
  })

  it('explique l’échec et permet de réessayer', async () => {
    const user = userEvent.setup()
    const failure = new AxiosError(
      'Échec',
      'ERR_BAD_REQUEST',
      {} as never,
      {} as never,
      { data: { detail: 'Le serveur a répondu 500.' } } as never,
    )

    const postsRefetch = vi.fn()
    const historyRefetch = vi.fn()

    postsMock.mockReturnValue({
      ...pageResult(0, [], { error: failure }),
      refetch: postsRefetch,
    } as unknown as ReturnType<typeof usePosts>)
    historyMock.mockReturnValue({
      ...pageResult(0, []),
      refetch: historyRefetch,
    } as unknown as ReturnType<typeof useAiHistory>)

    renderWithProviders(<DashboardPage />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le serveur a répondu 500.',
    )

    await user.click(screen.getByRole('button', { name: 'Réessayer' }))

    await waitFor(() => {
      expect(postsRefetch).toHaveBeenCalledTimes(1)
      expect(historyRefetch).toHaveBeenCalledTimes(1)
    })
  })
})
