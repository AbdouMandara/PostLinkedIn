const DEVICE_ID_KEY = 'postbridge.device_id'

/** Identifiant d'appareil stable (localStorage) — lié aux tokens côté API. */
export function getDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY)
    if (existing) return existing

    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `device-${Date.now()}-${Math.random().toString(36).slice(2)}`
    window.localStorage.setItem(DEVICE_ID_KEY, generated)
    return generated
  } catch {
    // Stockage indisponible (navigation privée…) : identifiant éphémère.
    return `device-${Date.now()}`
  }
}

/** Nom d'appareil affiché dans la liste des sessions. */
export function getDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Appareil'
  const ua = navigator.userAgent

  if (/Edg\//.test(ua)) return 'Edge'
  if (/OPR\//.test(ua)) return 'Opera'
  if (/Firefox\//.test(ua)) return 'Firefox'
  if (/Chrome\//.test(ua)) return 'Chrome'
  if (/Safari\//.test(ua)) return 'Safari'
  return 'Navigateur'
}

/** Type d'appareil attendu par l'API (`web` | `ios` | `android` | `other`). */
export function getDeviceType(): 'web' | 'other' {
  if (typeof navigator === 'undefined') return 'other'
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'other' : 'web'
}
