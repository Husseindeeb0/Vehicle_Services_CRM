/** Field name => error message. */
export type FormErrors<T> = Partial<Record<keyof T, string>>

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.values(errors).some(Boolean)
}

export function requiredText(value: string, label: string, max: number): string | undefined {
  const text = value.trim()
  if (text === '') {
    return `${label} is required.`
  }

  return text.length > max ? `${label} may not be longer than ${max} characters.` : undefined
}
