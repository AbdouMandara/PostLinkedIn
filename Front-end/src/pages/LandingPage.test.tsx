import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../test/render'
import LandingPage from './LandingPage'

describe('LandingPage', () => {
  it('présente la plateforme', () => {
    renderWithProviders(<LandingPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: /transforme une idée/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/LinkedIn et X/i)).toBeInTheDocument()
  })

  it('propose deux fois le chemin vers l’inscription', () => {
    renderWithProviders(<LandingPage />)

    const links = screen.getAllByRole('link', { name: /rejoins-nous/i })
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/join')
    }
  })

  it('pointe vers la section « comment ça marche »', () => {
    renderWithProviders(<LandingPage />)

    const anchor = screen.getByRole('link', {
      name: /voir comment ça marche/i,
    })
    expect(anchor).toHaveAttribute('href', '#comment-ca-marche')
    expect(document.getElementById('comment-ca-marche')).not.toBeNull()
  })

  it('explique les trois étapes', () => {
    renderWithProviders(<LandingPage />)

    for (const title of [
      'Écris ton idée',
      'Deux versions sont générées',
      'Copie et publie',
    ]) {
      expect(
        screen.getByRole('heading', { level: 3, name: title }),
      ).toBeInTheDocument()
    }
  })

  it('annonce les trois bénéfices', () => {
    renderWithProviders(<LandingPage />)

    for (const title of [
      'Un texte, deux rédactions',
      'Tu gardes la main',
      'Rien ne se perd',
    ]) {
      expect(
        screen.getByRole('heading', { level: 3, name: title }),
      ).toBeInTheDocument()
    }
  })

  it('donne un nom accessible à l’aperçu produit', () => {
    renderWithProviders(<LandingPage />)

    const preview = screen.getByRole('img', { name: /aperçu/i })

    expect(preview).toHaveAccessibleName(
      /une idée transformée en deux versions.*linkedin.*x/i,
    )
  })

  it('reste lisible quand IntersectionObserver est absent', () => {
    // jsdom n'implémente pas l'API : le contenu ne doit jamais rester masqué.
    renderWithProviders(<LandingPage />)

    expect(
      screen.getByRole('heading', { name: 'Ce que tu obtiens' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Prêt à écrire ton premier post ?' }),
    ).toBeInTheDocument()
  })

  it('nomme les trois sections pour les lecteurs d’écran', () => {
    renderWithProviders(<LandingPage />)

    const regions = screen.getAllByRole('region')
    expect(regions).toHaveLength(3)
    expect(regions[0]).toHaveAccessibleName('Comment ça marche')
    expect(regions[1]).toHaveAccessibleName('Ce que tu obtiens')
    expect(regions[2]).toHaveAccessibleName('Prêt à écrire ton premier post ?')
  })
})
