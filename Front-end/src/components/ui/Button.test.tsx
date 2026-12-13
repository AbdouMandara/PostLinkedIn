import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('est de type button par défaut (ne soumet pas de formulaire)', () => {
    render(<Button>Envoyer</Button>)

    expect(screen.getByRole('button', { name: 'Envoyer' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  it('déclenche onClick au clic', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Générer</Button>)

    await user.click(screen.getByRole('button', { name: 'Générer' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('est inactif quand `disabled`', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Générer
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Générer' })
    expect(button).toBeDisabled()

    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('passe en attente avec `loading` : spinner, aria-busy, désactivé', () => {
    render(<Button loading>Publier</Button>)

    const button = screen.getByRole('button', { name: 'Publier' })
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
    expect(button.querySelector('.animate-spin')).not.toBeNull()
    // Le spinner est décoratif : le nom du bouton reste son libellé.
    expect(button).toHaveAccessibleName('Publier')
  })

  it('applique les classes de la variante demandée', () => {
    const { rerender } = render(<Button variant="danger">Supprimer</Button>)
    expect(screen.getByRole('button')).toHaveClass('bg-error')

    rerender(<Button variant="outline">Annuler</Button>)
    expect(screen.getByRole('button')).toHaveClass('border-line')
  })

  it('fusionne les classes personnalisées', () => {
    render(<Button className="w-full">Continuer</Button>)

    expect(screen.getByRole('button')).toHaveClass('w-full', 'bg-primary')
  })
})
