import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useInView } from './useInView'

/** Double d'IntersectionObserver piloté à la main dans les tests. */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = []

  observed: Element[] = []
  disconnected = false
  root = null
  rootMargin = ''
  thresholds: number[] = []
  callback: IntersectionObserverCallback
  options?: IntersectionObserverInit

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback
    this.options = options
    FakeIntersectionObserver.instances.push(this)
  }

  observe(element: Element) {
    this.observed.push(element)
  }

  unobserve() {}

  disconnect() {
    this.disconnected = true
  }

  takeRecords() {
    return [] as IntersectionObserverEntry[]
  }
}

function Probe() {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <div ref={ref} data-testid="probe">
      {inView ? 'visible' : 'cache'}
    </div>
  )
}

function intersect(io: FakeIntersectionObserver, isIntersecting: boolean) {
  act(() => {
    io.callback(
      [{ isIntersecting, target: io.observed[0] } as IntersectionObserverEntry],
      io as unknown as IntersectionObserver,
    )
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  FakeIntersectionObserver.instances = []
})

describe('useInView', () => {
  it('révèle le contenu quand l’API n’est pas disponible', () => {
    vi.stubGlobal('IntersectionObserver', undefined)

    render(<Probe />)

    expect(screen.getByTestId('probe')).toHaveTextContent('visible')
    expect(FakeIntersectionObserver.instances).toHaveLength(0)
  })

  it('observe l’élément puis le révèle à l’intersection', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)

    render(<Probe />)
    expect(screen.getByTestId('probe')).toHaveTextContent('cache')

    expect(FakeIntersectionObserver.instances).toHaveLength(1)
    const observer = FakeIntersectionObserver.instances[0]
    expect(observer.observed).toHaveLength(1)

    intersect(observer, true)

    expect(screen.getByTestId('probe')).toHaveTextContent('visible')
    expect(observer.disconnected).toBe(true)
  })

  it('reste masqué tant que l’élément n’entre pas dans le viewport', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)

    render(<Probe />)
    const observer = FakeIntersectionObserver.instances[0]

    intersect(observer, false)
    expect(screen.getByTestId('probe')).toHaveTextContent('cache')

    intersect(observer, true)
    expect(screen.getByTestId('probe')).toHaveTextContent('visible')
  })
})
