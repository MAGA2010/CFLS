const pad = (value: number): string => String(value).padStart(2, '0')

/** `2026-12-11 19:31` in the browser's local time zone, or `—` when absent. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function shortId(value: string | null | undefined): string {
  if (!value) return '—'
  return value.slice(0, 8)
}

/**
 * The API returns actor UUIDs only (no user directory in contract v1). Show the
 * current user's own name where we can, and a short id otherwise.
 */
export function actorLabel(id: string | null | undefined, currentUserId: string | undefined, currentUsername: string | undefined): string {
  if (!id) return '—'
  if (currentUserId && id === currentUserId) return `${currentUsername ?? '我'}（我）`
  return shortId(id)
}

/** Counts user-perceived characters so a Chinese body is not under-counted. */
export function charCount(value: string): number {
  return [...value].length
}

export function truncate(value: string, max = 60): string {
  return value.length > max ? `${value.slice(0, max)}…` : value
}
