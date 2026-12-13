/* Formatage à l'affichage : dates DRF (ISO) et textes des générations. */

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function parse(value: string): Date | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** `2026-12-13T01:29:24Z` → `13 déc. 2026` (chaîne vide si illisible). */
export function formatDate(value: string): string {
  const date = parse(value)
  return date ? dateFormat.format(date) : ''
}

/** `2026-12-13T01:29:24Z` → `13 déc., 01:29`. */
export function formatDateTime(value: string): string {
  const date = parse(value)
  return date ? dateTimeFormat.format(date) : ''
}

/** Tronque sans casser les mots, en terminant par une ellipse. */
export function truncate(text: string, max = 140): string {
  const clean = text.trim()
  if (clean.length <= max) return clean

  const cut = clean.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

const GENERATION_STATUSES: Record<string, string> = {
  PENDING: 'En attente',
  PROCESSING: 'En cours',
  SUCCESS: 'Succès',
  FAILED: 'Échec',
}

/** Clé de statut DRF → libellé français. */
export function generationStatusLabel(status: string): string {
  return GENERATION_STATUSES[status] ?? status
}
