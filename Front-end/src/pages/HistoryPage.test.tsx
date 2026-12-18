import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAiHistory } from '../hooks/useAiHistory'
import { archiveGeneration } from '../services/ai.service'
import { renderWithProviders } from '../test/render'
import type { AIGeneration } from '../types/api'
import HistoryPage from './HistoryPage'

vi.mock('../hooks/useAiHistory', () => ({ useAiHistory: vi.fn() }))
vi.mock('../services/ai.service', () => ({
  archiveGeneration: vi.fn(),
}))

const historyMock = vi.mocked(useAiHistory)
const archiveGenerationMock = vi.mocked(archiveGeneration)

function makeGeneration(index: number): AIGeneration {
  const created = `2026-12-0${(index % 9) + 1}T11:00:00Z`
  return {
    id: `g-${index}`,
    post: `p-${index}`,
    version_x: `Version X de l’idée ${index}`,
    version_linkedin: `Version LinkedIn de l’idée ${index}`,
    model_used: 'simulated',
    prompt_version: 'v1',
    status: index % 2 === 0 ? 'SUCCESS' : 'PENDING',
    error_message: '',
    created_at: created,
    updated_at: created,
    post_details: `Idée de post numéro ${index}`,
    is_archived: false,
  }
}

function pageResult(
  count: number,
  results: unknown[],
  extra: {
    isPending?: boolean
    isFetching?: boolean
    error?: unknown
    hasNextPage?: boolean
    fetchNextPage?: ReturnType<typeof vi.fn>
  } = {},
) {
  return {
    isPending: extra.isPending ?? false,
    isFetching: extra.isFetching ?? false,
    isError: Boolean(extra.error),
    error: extra.error ?? null,
    data: {
      pages: [
        {
          count,
          next: extra.hasNextPage ? 'http://localhost/api/v1/ai/ai/?page=2' : null,
          previous: null,
          results,
        },
      ],
      pageParams: [1],
    },
    hasNextPage: extra.hasNextPage ?? false,
    fetchNextPage: extra.fetchNextPage ?? vi.fn(),
    refetch: vi.fn(),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('HistoryPage', () => {
  it('affiche des squelettes pendant le chargement initial', () => {
    historyMock.mockReturnValue(
      pageResult(0, [], { isPending: true }) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(
      screen.getByText('Chargement de l’historique…'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Idée de post')).not.toBeInTheDocument()
  })

  it('affiche les générations avec idée tronquée, statut et date', () => {
    // index 2 → SUCCESS, index 1 → PENDING
    historyMock.mockReturnValue(
      pageResult(
        5,
        [makeGeneration(2), makeGeneration(1)],
      ) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    const cards = screen.getAllByRole('group')
    expect(cards).toHaveLength(2)

    // card 0 = génération 2 (SUCCESS)
    expect(within(cards[0]).getByText('Idée de post numéro 2')).toBeInTheDocument()
    expect(within(cards[0]).getByText('Succès')).toBeInTheDocument()
    expect(
      within(cards[0]).getByText(/\d{1,2} déc\.,? \d{2}:\d{2}/),
    ).toBeInTheDocument()

    // card 1 = génération 1 (PENDING)
    expect(within(cards[1]).getByText('Idée de post numéro 1')).toBeInTheDocument()
    expect(within(cards[1]).getByText('En attente')).toBeInTheDocument()
  })

  it('déplie et replie les deux versions d’une génération', async () => {
    const user = userEvent.setup()
    historyMock.mockReturnValue(
      pageResult(1, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    const card = screen.getAllByRole('group')[0]
    await user.click(within(card).getByRole('button', { name: /afficher les deux versions/i }))

    expect(within(card).getByText('Version LinkedIn de l’idée 1')).toBeInTheDocument()
    expect(within(card).getByText('Version X de l’idée 1')).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: /masquer les versions/i }))
    expect(
      within(card).queryByText('Version LinkedIn de l’idée 1'),
    ).not.toBeInTheDocument()
  })

  it('copie la version demandée dans le presse-papiers', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    historyMock.mockReturnValue(
      pageResult(1, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    const card = screen.getAllByRole('group')[0]
    await user.click(within(card).getByRole('button', { name: /afficher les deux versions/i }))

    const linkedinBlock = within(card).getAllByRole('group')[0]
    await user.click(within(linkedinBlock).getByRole('button', { name: /copier/i }))

    expect(await within(linkedinBlock).findByRole('button', { name: /copié/i }))
    expect(writeText).toHaveBeenCalledWith('Version LinkedIn de l’idée 1')
  })

  it('charge 20 de plus quand on clique sur le bouton', async () => {
    const user = userEvent.setup()
    const fetchNextPage = vi.fn()
    historyMock.mockReturnValue(
      pageResult(40, [makeGeneration(1)], {
        hasNextPage: true,
        fetchNextPage,
      }) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    await user.click(
      screen.getByRole('button', { name: /charger 20 de plus/i }),
    )

    expect(fetchNextPage).toHaveBeenCalledTimes(1)
  })

  it('désactive le bouton pendant le chargement de la page suivante', () => {
    historyMock.mockReturnValue(
      pageResult(40, [makeGeneration(1)], {
        hasNextPage: true,
        isFetching: true,
      }) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    const button = screen.getByRole('button', { name: /chargement…/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('affiche le total de générations dans le chapô', () => {
    historyMock.mockReturnValue(
      pageResult(7, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    expect(
      screen.getByText(/7 générations retrouvées/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/1 génération retrouvée/i),
    ).not.toBeInTheDocument()
  })

  it('affiche le chapô au singulier pour une génération', () => {
    historyMock.mockReturnValue(
      pageResult(1, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    expect(screen.getByText(/1 génération retrouvée/i)).toBeInTheDocument()
  })

  it('propose de créer un post quand l’historique est vide', () => {
    historyMock.mockReturnValue(
      pageResult(0, []) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    expect(
      screen.getByRole('heading', { name: 'Aucune génération pour l’instant' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /créer un post/i })).toHaveAttribute(
      'href',
      '/app/create',
    )
    expect(screen.queryAllByRole('group')).toHaveLength(0)
  })

  it('affiche l’erreur et permet de réessayer', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    const failure = new AxiosError(
      'Échec',
      'ERR_BAD_REQUEST',
      {} as never,
      {} as never,
      { data: { detail: 'Le serveur a répondu 500.' } } as never,
    )

    historyMock.mockReturnValue(
      {
        ...pageResult(0, [], { error: failure }),
        refetch,
      } as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur a répondu 500.',
    )
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('affiche le bouton "Archiver" sur une génération non archivée', () => {
    historyMock.mockReturnValue(
      pageResult(1, [makeGeneration(1)]) as unknown as ReturnType<
        typeof useAiHistory
      >,
    )

    renderWithProviders(<HistoryPage />)

    const card = screen.getAllByRole('group')[0]
    expect(
      within(card).getByRole('button', { name: /archiver/i }),
    ).toBeInTheDocument()
    expect(
      within(card).queryByRole('button', { name: /restaurer/i }),
    ).not.toBeInTheDocument()
  })

  it('affiche le bouton "Restaurer" sur une génération archivée', () => {
    historyMock.mockReturnValue(
      pageResult(1, [
        { ...makeGeneration(1), is_archived: true },
      ]) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    const card = screen.getAllByRole('group')[0]
    expect(
      within(card).getByRole('button', { name: /restaurer/i }),
    ).toBeInTheDocument()
    expect(
      within(card).queryByRole('button', { name: /archiver/i }),
    ).not.toBeInTheDocument()
    // L’icône œil indique l’état archivé.
    expect(card.querySelector('svg')).not.toBeNull()
  })

  it('filtre les générations archivées', async () => {
    const user = userEvent.setup()
    historyMock.mockReturnValue(
      pageResult(3, [
        makeGeneration(1),
        { ...makeGeneration(2), is_archived: true },
        { ...makeGeneration(3), is_archived: true },
      ]) as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    // Par défaut, tout s'affiche.
    expect(screen.getAllByRole('group')).toHaveLength(3)

    // Ouvrir le menu de filtre (icône à droite du titre).
    await user.click(
      screen.getByRole('button', { name: /filtrer les générations/i }),
    )

    // Filtrer sur les archivées.
    await user.click(
      screen.getByRole('button', { name: /archivées/i }),
    )
    expect(screen.getAllByRole('group')).toHaveLength(2)

    // Filtrer sur les actives.
    await user.click(
      screen.getByRole('button', { name: /filtrer les générations/i }),
    )
    await user.click(
      screen.getByRole('button', { name: /actives/i }),
    )
    expect(screen.getAllByRole('group')).toHaveLength(1)
  })

  it('appelle l’API d’archivage et refetche quand on archive', async () => {
    const user = userEvent.setup()
    archiveGenerationMock.mockResolvedValue({
      ...makeGeneration(1),
      is_archived: true,
    } as AIGeneration)
    const refetch = vi.fn()

    historyMock.mockReturnValue(
      {
        ...pageResult(1, [makeGeneration(1)]),
        refetch,
      } as unknown as ReturnType<typeof useAiHistory>,
    )

    renderWithProviders(<HistoryPage />)

    const card = screen.getAllByRole('group')[0]
    await user.click(
      within(card).getByRole('button', { name: /archiver/i }),
    )

    expect(archiveGenerationMock).toHaveBeenCalledWith('g-1', true)
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
