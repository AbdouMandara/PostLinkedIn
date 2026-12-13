import { describe, expect, it } from 'vitest'
import {
  aiGenerationSchema,
  authSessionSchema,
  generateAiResultSchema,
  paginatedSchema,
  postSchema,
  userSchema,
} from './api.schema'

// Miroir des réponses réelles du backend (vérifiées en smoke test).
const user = {
  id: '05468b33-d41c-4534-a319-ee969b3e67a3',
  email: 'jane.doe@example.com',
  username: 'janedoe',
  first_name: 'Jane',
  last_name: 'Doe',
  connected_with_google: true,
  connected_with_x: false,
  connected_with_linkedin: false,
  date_joined: '2026-12-13T01:29:24.965534Z',
}

const device = {
  id: 'd-1',
  device_id: 'device-1',
  device_name: 'Chrome',
  device_type: 'web',
  browser: 'Chrome',
  last_activity: '2026-12-13T01:29:24.965534Z',
  created_at: '2026-12-13T01:29:24.965534Z',
  is_active: true,
}

describe('userSchema', () => {
  it('accepte un profil tel que renvoyé par /profile/', () => {
    expect(userSchema.safeParse(user).success).toBe(true)
  })

  it('refuse un profil incomplet', () => {
    const withoutId: Record<string, unknown> = { ...user }
    delete withoutId.id
    expect(userSchema.safeParse(withoutId).success).toBe(false)
  })
})

describe('authSessionSchema', () => {
  it('accepte la réponse de login (refresh absent : cookie httpOnly)', () => {
    const session = {
      user,
      tokens: { access: 'eyJhbGciOiJIUzI1NiJ9.abc' },
      device,
    }
    expect(authSessionSchema.safeParse(session).success).toBe(true)
  })

  it('exige un access token', () => {
    const session = { user, tokens: {}, device }
    expect(authSessionSchema.safeParse(session).success).toBe(false)
  })
})

describe('postSchema', () => {
  it('accepte un post tel que renvoyé par /posts/posts/', () => {
    const post = {
      id: 'p-1',
      user,
      text: 'Mon idée de post',
      url_media: '',
      created_at: '2026-12-13T01:30:00Z',
      updated_at: '2026-12-13T01:30:00Z',
    }
    expect(postSchema.safeParse(post).success).toBe(true)
  })
})

describe('generateAiResultSchema', () => {
  it('accepte les deux versions de /generate_ai/', () => {
    const result = {
      status: 'SUCCESS',
      message: 'Généré.',
      versions: { linkedin: 'Version LinkedIn', twitter: 'Version X' },
    }
    expect(generateAiResultSchema.safeParse(result).success).toBe(true)
  })

  it('exige bien les deux versions', () => {
    const result = { status: 'SUCCESS', message: 'ok', versions: { linkedin: '' } }
    expect(generateAiResultSchema.safeParse(result).success).toBe(false)
  })
})

describe('aiGenerationSchema', () => {
  it('accepte une entrée d’historique', () => {
    const entry = {
      id: 'a-1',
      post: 'p-1',
      version_x: 'Version X',
      version_linkedin: 'Version LinkedIn',
      model_used: 'gpt-4o-mini',
      prompt_version: 'v1',
      status: 'SUCCESS',
      error_message: '',
      created_at: '2026-12-13T01:30:00Z',
      updated_at: '2026-12-13T01:30:00Z',
      post_details: 'Mon idée de post',
    }
    expect(aiGenerationSchema.safeParse(entry).success).toBe(true)
  })
})

describe('paginatedSchema', () => {
  it('valide une pagination DRF', () => {
    const schema = paginatedSchema(postSchema)
    const page = {
      count: 42,
      next: '/api/v1/posts/posts/?page=2',
      previous: null,
      results: [],
    }
    expect(schema.safeParse(page).success).toBe(true)
  })

  it('refuse une liste brute (sans enveloppe)', () => {
    const schema = paginatedSchema(postSchema)
    expect(schema.safeParse([]).success).toBe(false)
  })
})
