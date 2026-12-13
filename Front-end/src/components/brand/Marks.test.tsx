import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LinkedinMark, XMark } from './Marks'

// Papicons ne fournit pas de logo de plateforme : ces marques sont
// dessinées sur mesure (tracés officiels, monochromes).
describe('Marques de plateforme', () => {
  it('rend le logo LinkedIn avec un nom accessible', () => {
    render(<LinkedinMark />)

    const logo = screen.getByRole('img', { name: 'LinkedIn' })
    expect(logo.tagName.toLowerCase()).toBe('svg')
    expect(logo).toHaveAttribute('viewBox', '0 0 24 24')
  })

  it('rend le logo X avec un nom accessible', () => {
    render(<XMark />)

    expect(screen.getByRole('img', { name: 'X' })).toBeInTheDocument()
  })

  it('accepte un titre personnalisé', () => {
    render(<LinkedinMark title="Compte LinkedIn" />)

    expect(screen.getByRole('img', { name: 'Compte LinkedIn' })).toBeInTheDocument()
  })
})
