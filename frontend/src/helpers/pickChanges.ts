/** Only the fields whose value is different, for a PATCH. */
export function pickChanges<T extends object>(before: T, after: T): Partial<T> {
  const changes: Partial<T> = {}
  for (const key of Object.keys(after) as (keyof T)[]) {
    if (after[key] !== before[key]) {
      changes[key] = after[key]
    }
  }

  return changes
}
