import { z } from 'zod'

/* Schéma du formulaire de création de post — champ unique (brief). */

export const createPostSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Écris ton idée avant de générer.')
    .max(5000, '5000 caractères maximum.'),
})
export type CreatePostValues = z.infer<typeof createPostSchema>
