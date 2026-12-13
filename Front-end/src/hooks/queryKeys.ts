/**
 * Clés de cache TanStack Query — un seul endroit pour les déclarer,
 * afin d'éviter les invalidations « à la lettre » qui ne matchent rien.
 */
export const queryKeys = {
  session: ['session'] as const,
  posts: ['posts'] as const,
  aiHistory: ['ai', 'history'] as const,
} as const
