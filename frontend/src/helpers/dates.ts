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
