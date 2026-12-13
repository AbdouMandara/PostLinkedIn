import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

// Test de fumée : valide la chaîne Vitest + jsdom + Testing Library + React 19.
describe('App', () => {
  it('se monte dans le document sans erreur', () => {
    const { container } = render(<App />)

    expect(container).toBeInTheDocument()
  })
})
