/** For a datetime-local input: 2026-12-25T10:00, in the admin's own timezone. */
export function toDateTimeLocal(value?: string | null): string {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16)
  }

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return '—'
  }
  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

/** Only the day: 2026-12-25. */
export function formatDay(value?: string | null): string {
  return value ? value.slice(0, 10) : '—'
}

/** The day of a moment, in the admin's own timezone. For a value that is only a day, use formatDay. */
export function formatLocalDay(value?: string | null): string {
  return value ? toDateTimeLocal(value).slice(0, 10) : '—'
}

/** From today to a day such as 2026-12-25: 0 = today, negative = it has passed. */
export function daysUntil(day: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Rounded, because a day with a clock change does not have 24 hours.
  return Math.round((new Date(`${day}T00:00`).getTime() - today.getTime()) / 86_400_000)
}
