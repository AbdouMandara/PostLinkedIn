/**
 * La pagination DRF renvoie des URLs (`…?page=2`) dans `next`/`previous`.
 * On en extrait le numéro de page pour alimenter `useInfiniteQuery`.
 */
export function pageFromUrl(url: string | null | undefined): number | undefined {
  if (!url) return undefined

  try {
    const base =
      typeof window === 'undefined' ? 'http://localhost' : window.location.origin
    const raw = new URL(url, base).searchParams.get('page')
    const page = raw === null ? Number.NaN : Number(raw)
    return Number.isFinite(page) && page > 0 ? page : undefined
  } catch {
    return undefined
  }
}
