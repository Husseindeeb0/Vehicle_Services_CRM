import { requiredText, type FormErrors } from './sharedValidator'

const MAX_SUB_SERVICES = 50

/** One row of the form's sub-services. */
export interface SubServiceForm {
  /** Tells the rows apart, because a new one has no ID yet. */
  key: number
  /** null = a new one. */
  sub_service_id: number | null
  name: string
  is_active: boolean
  /** A saved one that will be removed. It stays visible until saving, so this can be undone. */
  is_removed: boolean
}

/** What the inputs hold, not what the API receives. */
export interface ServiceForm {
  name: string
  description: string
  is_active: boolean
  sub_services: SubServiceForm[]
}

export function validateService(form: ServiceForm): FormErrors<ServiceForm> {
  const count = form.sub_services.filter((row) => !row.is_removed).length

  return {
    name: requiredText(form.name, 'Name', 100),
    description: form.description.trim().length > 2000 ? 'Description may not be longer than 2000 characters.' : undefined,
    sub_services: count > MAX_SUB_SERVICES ? `A service may not have more than ${MAX_SUB_SERVICES} sub-services.` : undefined,
  }
}

/** Row key => error message, to show each one under its own row. */
export function validateSubServices(rows: SubServiceForm[]): Partial<Record<number, string>> {
  const errors: Partial<Record<number, string>> = {}
  const names = new Set<string>()

  for (const row of rows.filter((row) => !row.is_removed)) {
    const name = row.name.trim().toLowerCase()
    errors[row.key] = requiredText(row.name, 'Name', 100) ?? (names.has(name) ? 'This service already has a sub-service with this name.' : undefined)
    names.add(name)
  }

  return errors
}
