import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCopyToClipboard } from './useCopyToClipboard'

function stubClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
}

function stubExecCommand(copied: boolean) {
  Object.defineProperty(document, 'execCommand', {
    value: vi.fn(() => copied),
    configurable: true,
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  // jsdom n'implémente ni la Clipboard API ni execCommand : on repart de zéro.
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
})

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
})

describe('useCopyToClipboard', () => {
  it('copie via la Clipboard API et marque le bloc', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)

    const { result } = renderHook(() => useCopyToClipboard(1000))

    let copied = false
    await act(async () => {
      copied = await result.current.copy('linkedin', 'texte à copier')
    })

    expect(copied).toBe(true)
    expect(writeText).toHaveBeenCalledWith('texte à copier')
    expect(result.current.copiedId).toBe('linkedin')
    expect(result.current.failedId).toBeNull()
  })

  it('revient à l’état initial une fois le délai écoulé', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))

    const { result } = renderHook(() => useCopyToClipboard(500))

    await act(async () => {
      await result.current.copy('twitter', 'texte')
    })
    expect(result.current.copiedId).toBe('twitter')

    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(result.current.copiedId).toBeNull()
    expect(result.current.failedId).toBeNull()
  })

  it('rejoue le délai à chaque nouvelle copie', async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined))

    const { result } = renderHook(() => useCopyToClipboard(500))

    await act(async () => {
      await result.current.copy('linkedin', 'premier')
    })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    await act(async () => {
      await result.current.copy('twitter', 'second')
    })

    act(() => {
      vi.advanceTimersByTime(300) // 600 ms au total, 300 depuis la 2e copie
    })
    expect(result.current.copiedId).toBe('twitter')

    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(result.current.copiedId).toBeNull()
  })

  it('bascule sur execCommand quand la Clipboard API est absente', async () => {
    stubExecCommand(true)

    const { result } = renderHook(() => useCopyToClipboard())

    let copied = false
    await act(async () => {
      copied = await result.current.copy('linkedin', 'texte')
    })

    expect(copied).toBe(true)
    expect(result.current.copiedId).toBe('linkedin')
  })

  it('signale l’échec quand rien n’est disponible', async () => {
    const { result } = renderHook(() => useCopyToClipboard())

    let copied = true
    await act(async () => {
      copied = await result.current.copy('twitter', 'texte')
    })

    expect(copied).toBe(false)
    expect(result.current.failedId).toBe('twitter')
    expect(result.current.copiedId).toBeNull()
  })

  it('signale l’échec si le navigateur refuse la copie', async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error('denied')))
    stubExecCommand(false)

    const { result } = renderHook(() => useCopyToClipboard())

    let copied = true
    await act(async () => {
      copied = await result.current.copy('linkedin', 'texte')
    })

    expect(copied).toBe(false)
    expect(result.current.failedId).toBe('linkedin')
  })
})
