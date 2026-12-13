import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, generationStatusLabel, truncate } from './format'

describe('formatDate', () => {
  it('formate une date DRF lisible', () => {
    const label = formatDate('2026-06-15T09:30:00Z')

    expect(label).toContain('2026')
    expect(label).toContain('15')
    expect(label.length).toBeGreaterThanOrEqual(8)
  })

  it('renvoie une chaîne vide si la date est illisible', () => {
    expect(formatDate('pas-une-date')).toBe('')
    expect(formatDate('')).toBe('')
  })
})

describe('formatDateTime', () => {
  it('ajoute l’heure à la date', () => {
    const label = formatDateTime('2026-06-15T09:30:00Z')

    expect(label).toContain('15')
    expect(label).toContain(':')
  })

  it('renvoie une chaîne vide si la date est illisible', () => {
    expect(formatDateTime('n’importe quoi')).toBe('')
  })
})

describe('truncate', () => {
  it('ne touche pas un texte court', () => {
    expect(truncate('Une idée courte')).toBe('Une idée courte')
  })

  it('tronque en fin de mot et ajoute une ellipse', () => {
    const text = 'aaa bbbb cccc dddd eeee ffff'
    const cut = truncate(text, 20)

    expect(cut.endsWith('…')).toBe(true)
    expect(cut.length).toBeLessThanOrEqual(21)
    expect(cut).not.toContain('eeee') // s'arrête en fin de mot
  })

  it('tronque d’office sans borne explicite', () => {
    const cut = truncate('mot '.repeat(100))

    expect(cut.length).toBeLessThanOrEqual(141)
    expect(cut.endsWith('…')).toBe(true)
  })

  it('ignore les espaces de début et de fin', () => {
    expect(truncate('  déjà nettoyé  ')).toBe('déjà nettoyé')
  })
})

describe('generationStatusLabel', () => {
  it('traduit les statuts renvoyés par l’API', () => {
    expect(generationStatusLabel('SUCCESS')).toBe('Succès')
    expect(generationStatusLabel('FAILED')).toBe('Échec')
    expect(generationStatusLabel('PENDING')).toBe('En attente')
    expect(generationStatusLabel('PROCESSING')).toBe('En cours')
  })

  it('retour tel quel si le statut est inconnu', () => {
    expect(generationStatusLabel('SOMETHING_NEW')).toBe('SOMETHING_NEW')
  })
})
