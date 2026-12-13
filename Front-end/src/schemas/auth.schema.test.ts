import { describe, expect, it } from 'vitest'
import {
  loginSchema,
  registerSchema,
  type LoginValues,
  type RegisterValues,
} from './auth.schema'

const validLogin: LoginValues = {
  email: 'jane.doe@example.com',
  password: 'MotDePasse-1',
}

const validRegister: RegisterValues = {
  username: 'janedoe',
  email: 'jane.doe@example.com',
  password: 'MotDePasse-1',
  password_confirm: 'MotDePasse-1',
}

describe('loginSchema', () => {
  it('accepte des identifiants valides', () => {
    expect(loginSchema.safeParse(validLogin).success).toBe(true)
  })

  it('exige un e-mail', () => {
    const result = loginSchema.safeParse({ ...validLogin, email: '   ' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe('Adresse e-mail requise.')
  })

  it('refuse un e-mail mal formé', () => {
    const result = loginSchema.safeParse({ ...validLogin, email: 'pas-un-email' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe('Adresse e-mail invalide.')
  })

  it('exige un mot de passe', () => {
    const result = loginSchema.safeParse({ ...validLogin, password: '' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe('Mot de passe requis.')
  })
})

describe('registerSchema', () => {
  it('accepte une inscription valide', () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true)
  })

  it('rogne les espaces autour des valeurs', () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      username: '  janedoe  ',
    })
    expect(result.success).toBe(true)
    expect(result.data?.username).toBe('janedoe')
  })

  it('exige au moins 8 caractères de mot de passe (règle backend)', () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      password: 'court',
      password_confirm: 'court',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe('8 caractères minimum.')
  })

  it('signale un mot de passe de confirmation différent', () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      password_confirm: 'AutreMotDePasse',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['password_confirm'])
    expect(result.error?.issues[0].message).toBe(
      'Les mots de passe ne correspondent pas.',
    )
  })

  it('valide le nom d’utilisateur comme Django (format)', () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      username: 'non valide !',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      'Lettres, chiffres et . @ + - _ uniquement.',
    )
  })

  it('refuse un nom d’utilisateur trop court', () => {
    const result = registerSchema.safeParse({ ...validRegister, username: 'ab' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      'Nom d’utilisateur : 3 caractères minimum.',
    )
  })
})
