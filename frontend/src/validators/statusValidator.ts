import type { StatusType } from '../types/statusTypes'
import { requiredText, type FormErrors } from './sharedValidator'

/** What the inputs hold, not what the API receives. */
export interface StatusForm {
  type: StatusType
  name: string
  /** '' = no color. */
  color: string
  is_default: boolean
}

export function validateStatus(form: StatusForm): FormErrors<StatusForm> {
  return {
    name: requiredText(form.name, 'Name', 50),
    color: form.color === '' || /^#[0-9A-Fa-f]{6}$/.test(form.color) ? undefined : 'The color must be a hexadecimal value such as #22C55E.',
  }
}
