import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('joint les chaînes valides', () => {
    expect(cn('p-2', 'text-sm')).toBe('p-2 text-sm')
  })

  it('ignore les valeurs falsy et les tableaux imbriqués', () => {
    expect(cn('p-2', null, undefined, false, ['mt-1', ['mb-1']])).toBe(
      'p-2 mt-1 mb-1',
    )
  })

  it("retourne une chaîne vide sans entrée exploitable", () => {
    expect(cn()).toBe('')
    expect(cn(null, false)).toBe('')
  })
})
