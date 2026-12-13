import { describe, expect, it } from 'vitest'
import { pageFromUrl } from './pagination'

describe('pageFromUrl', () => {
  it('extrait le numéro de page d’une URL relative', () => {
    expect(pageFromUrl('/api/v1/posts/posts/?page=3')).toBe(3)
  })

  it('accepte une URL absolue', () => {
    expect(pageFromUrl('http://localhost:5173/api/v1/ai/ai/?page=12')).toBe(12)
  })

  it('renvoie undefined en fin de liste', () => {
    expect(pageFromUrl(null)).toBeUndefined()
    expect(pageFromUrl(undefined)).toBeUndefined()
  })

  it('renvoie undefined si le paramètre est absent ou invalide', () => {
    expect(pageFromUrl('/api/v1/posts/posts/')).toBeUndefined()
    expect(pageFromUrl('/api/v1/posts/posts/?page=abc')).toBeUndefined()
    expect(pageFromUrl('/api/v1/posts/posts/?page=0')).toBeUndefined()
    expect(pageFromUrl('::::')).toBeUndefined()
  })
})
