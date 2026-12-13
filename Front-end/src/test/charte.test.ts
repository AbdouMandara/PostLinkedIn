import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Garde-fou : la charte (Instructions_backend.md, section « Charte ») doit
// rester la source unique de vérité. Si une couleur de la charte disparaît
// d'index.css — ou si une couleur étrangère s'y glisse — ce test échoue.
const charte = readFileSync(
  join(process.cwd(), '../Instructions_backend.md'),
  'utf8',
)
const css = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')

const hexesOf = (source: string): string[] => [
  ...new Set(
    (source.match(/#[0-9a-f]{6}/gi) ?? []).map((hex) => hex.toLowerCase()),
  ),
]

const charteColors = hexesOf(charte)
const cssColors = hexesOf(css)

describe('charte graphique (index.css)', () => {
  it('reprend toutes les couleurs de la charte', () => {
    expect(charteColors.length).toBeGreaterThanOrEqual(14)

    for (const hex of charteColors) {
      expect(css.includes(hex), `couleur manquante : ${hex}`).toBe(true)
    }
  })

  it("ne contient aucune couleur étrangère à la charte", () => {
    const foreign = cssColors.filter((hex) => !charteColors.includes(hex))

    expect(foreign, `couleurs non charte : ${foreign.join(', ')}`).toEqual([])
  })

  it('définit les trois polices de la charte', () => {
    expect(css).toContain('IBM Plex Sans')
    expect(css).toContain('Inter')
    expect(css).toContain('JetBrains Mono')
  })

  it('active le thème PostBridge seul, par défaut (clair)', () => {
    expect(css).toContain('name: "postbridge"')
    expect(css).toContain('default: true')
    expect(css).toContain('themes: postbridge --default;')
    expect(css).toContain('color-scheme: light')
    // Aucun thème intégré daisyUI ne doit être réémis.
    expect(css).not.toContain('halloween')
  })

  it('respecte prefers-reduced-motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce')
  })
})
