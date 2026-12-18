import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
  it('affiche la marque complète', () => {
    const { container } = render(<Logo />)

    expect(screen.getByText('!')).toBeInTheDocument()
    expect(screen.getByText('Pozterrr')).toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeNull()
    // La marque graphique est décorative : le nom porte l'accessibilité.
    expect(container.querySelector('span[aria-hidden="true"]')).not.toBeNull()
  })

  it("peut afficher l'icône seule avec un nom accessible", () => {
    render(<Logo withText={false} />)

    expect(screen.queryByText('!Pozterrr')).not.toBeInTheDocument()
    expect(screen.getByLabelText('!Pozterrr')).toBeInTheDocument()
  })
})
