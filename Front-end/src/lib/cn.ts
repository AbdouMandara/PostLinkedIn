export type ClassValue =
  | string
  | number
  | null
  | undefined
  | false
  | ClassValue[]

/**
 * Fusionne des fragments de classes Tailwind, en ignorant les valeurs
 * falsy (`null`, `undefined`, `false`) et les tableaux imbriqués.
 *
 * Alternative légère à clsx/tailwind-merge : aucune dépendance externe.
 */
export function cn(...values: ClassValue[]): string {
  const classes: string[] = []

  for (const value of values) {
    if (!value && value !== 0) continue

    if (Array.isArray(value)) {
      const nested = cn(...value)
      if (nested) classes.push(nested)
      continue
    }

    classes.push(String(value))
  }

  return classes.join(' ')
}
