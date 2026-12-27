import { useState } from 'react'

/**
 * One key for each opened form, sent with every try to save it. The backend saves a key only once, so a second click, or a
 * retry after the answer was lost, never adds the same thing twice. It must not be made per click: every try would be new.
 */
export function useIdempotencyKey(): string {
  const [key] = useState(() => crypto.randomUUID())

  return key
}
