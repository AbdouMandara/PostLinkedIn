import { z } from 'zod'

/* =========================================================================
   Schémas de formulaire — validations côté client alignées sur le backend
   (Back-end/users/serializers.py : password min 8, password_confirm,
    username conforme au validateur Django).
   ========================================================================= */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Adresse e-mail requise.')
    .max(254, 'Adresse e-mail trop longue.')
    .regex(EMAIL_PATTERN, 'Adresse e-mail invalide.'),
  password: z.string().min(1, 'Mot de passe requis.'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Nom d’utilisateur : 3 caractères minimum.')
      .max(150, 'Nom d’utilisateur : 150 caractères maximum.')
      .regex(/^[\w.@+-]+$/, 'Lettres, chiffres et . @ + - _ uniquement.'),
    email: z
      .string()
      .trim()
      .min(1, 'Adresse e-mail requise.')
      .max(254, 'Adresse e-mail trop longue.')
      .regex(EMAIL_PATTERN, 'Adresse e-mail invalide.'),
    password: z
      .string()
      .min(8, '8 caractères minimum.')
      .max(128, '128 caractères maximum.'),
    password_confirm: z.string().min(8, '8 caractères minimum.'),
  })
  .refine((values) => values.password === values.password_confirm, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['password_confirm'],
  })
export type RegisterValues = z.infer<typeof registerSchema>
