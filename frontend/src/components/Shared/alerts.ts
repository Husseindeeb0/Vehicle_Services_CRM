/**
 * Opens the one AlertDialog of the site from anywhere, such as after a request:
 * showSuccess('Status added'), showError(getErrorMessage(error)), if (await confirmDelete('...')) { ... }
 */
export interface Alert {
  kind: 'success' | 'error' | 'confirm'
  message: string
  close: (confirmed: boolean) => void
}

let current: Alert | null = null
const listeners = new Set<() => void>()

function setCurrent(alert: Alert | null) {
  current = alert
  listeners.forEach((listener) => listener())
}

function open(kind: Alert['kind'], message: string): Promise<boolean> {
  // Only one at a time: a new one answers "no" to the one still open.
  current?.close(false)

  return new Promise((resolve) => {
    const alert: Alert = {
      kind,
      message,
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
  void open('success', message)
}

export function showError(message: string): void {
  void open('error', message)
}

/** True when the admin confirms. */
export function confirmDelete(message: string): Promise<boolean> {
  return open('confirm', message)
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
