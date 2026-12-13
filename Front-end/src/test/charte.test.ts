import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Garde-fou : la charte graphique doit rester la source unique de vérité.
// Si un hexadécimal ou une police de la charte disparaît, ce test échoue.
// (Vitest tourne avec `cwd` = racine de `Front-end/`.)
const charte = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')

describe('charte graphique (index.css)', () => {
  it('contient tous les hexadécimaux de la charte', () => {
    const hexes = [
      '#fcfcfd', // canvas
      '#f7f8fa', // surface-1
      '#f0f2f5', // surface-2
      '#e4e7ec', // line
      '#101828', // text-primary
      '#475467', // text-secondary
      '#98a2b3', // text-tertiary
      '#7c5cfc', // accent
      '#f4f1fe', // accent-soft
      '#6b4ae0', // accent-strong
      '#17b26a', // success
      '#f79009', // warning
      '#f04438', // error
    ]

    for (const hex of hexes) {
      expect(charte.includes(hex), `manquant : ${hex}`).toBe(true)
    }
  })

  it('définit les trois polices de la charte', () => {
    expect(charte).toContain('IBM Plex Sans')
    expect(charte).toContain('Inter')
    expect(charte).toContain('JetBrains Mono')
  })

  it('active le thème PostBridge par défaut (clair)', () => {
    expect(charte).toContain('name: "postbridge"')
    expect(charte).toContain('default: true')
    expect(charte).toContain('color-scheme: light')
  })

  it('respecte prefers-reduced-motion', () => {
    expect(charte).toContain('prefers-reduced-motion: reduce')
  })
})
