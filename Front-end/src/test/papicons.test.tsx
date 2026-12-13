import { render, screen } from '@testing-library/react'
import { Copy } from '@getpapillon/papicons'
import { describe, expect, it } from 'vitest'

// Vérifie que Papicons résout bien sur le web (et non sur l'entrée React Native).
describe('Papicons', () => {
  it('rend une icône SVG exploitable', () => {
    render(<Copy aria-label="Copier" />)

    const icon = screen.getByLabelText('Copier')
    expect(icon).toBeInTheDocument()
    expect(icon.tagName.toLowerCase()).toBe('svg')
  })
})
