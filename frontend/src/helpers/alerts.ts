/**
 * Opens the one AlertDialog of the site from anywhere, such as after a request:
 * showSuccess('Status added'), showError(getErrorMessage(error)), if (await confirmDelete('...')) { ... }
 * confirmAction() is for a question that is not about deleting.
 */

interface ConfirmTexts {
  title: string
  message: string
  confirmLabel: string
  /** False for a question about something good: a blue button instead of a red one. */
  isDanger?: boolean
}

export interface Alert {
  kind: 'success' | 'error' | 'confirm' | 'rateLimit'
  message: string
  /** Only for "confirm". */
  title?: string
  confirmLabel?: string
  isDanger?: boolean
  /** Only for "rateLimit". */
  waitSeconds?: number
  close: (confirmed: boolean) => void
}

let current: Alert | null = null
const listeners = new Set<() => void>()

function setCurrent(alert: Alert | null) {
  current = alert
  listeners.forEach((listener) => listener())
}

function open(kind: Alert['kind'], texts: Omit<Alert, 'kind' | 'close'>): Promise<boolean> {
  // Only one at a time: a new one answers "no" to the one still open.
  current?.close(false)

  return new Promise((resolve) => {
    const alert: Alert = {
      kind,
      ...texts,
      close: (confirmed) => {
        // An old message that closes late must not remove a newer one.
        if (current === alert) {
          setCurrent(null)
        }
        resolve(confirmed)
      },
    }
    setCurrent(alert)
  })
}

/** A short message that goes away by itself. */
export function showSuccess(message: string): void {
  void open('success', { message })
}

export function showError(message: string): void {
  // The refused request also reports its error. The waiting window already says it, with the time.
  if (current?.kind !== 'rateLimit') {
    void open('error', { message })
  }
}

/** Counts the seconds down. True when the time is over, false when the admin closes it earlier. */
export function showRateLimit(message: string, waitSeconds: number): Promise<boolean> {
  // One page sends several requests, and all of them are refused together: one window is enough.
  return current?.kind === 'rateLimit' ? Promise.resolve(false) : open('rateLimit', { message, waitSeconds })
}

/** True when the admin confirms. */
export function confirmAction(texts: ConfirmTexts): Promise<boolean> {
  return open('confirm', texts)
}

/** True when the admin confirms. */
export function confirmDelete(message: string): Promise<boolean> {
  return confirmAction({ title: 'Are you sure?', message, confirmLabel: 'Delete' })
}

/** For AlertDialog only. */
export function subscribeToAlerts(listener: () => void): () => void {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

/** For AlertDialog only. */
export function getAlert(): Alert | null {
  return current
}
