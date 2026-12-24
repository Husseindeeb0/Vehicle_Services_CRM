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

export function optionalText(value: string, label: string, max: number): string | undefined {
  return value.trim().length > max ? `${label} may not be longer than ${max} characters.` : undefined
}

/** Dollars: up to 99999999.99, as the database column. */
export function optionalAmount(value: string): string | undefined {
  const text = value.trim()

  return text === '' || /^\d{1,8}(\.\d{1,2})?$/.test(text) ? undefined : 'Write the amount as a number, such as 150 or 150.50.'
}
