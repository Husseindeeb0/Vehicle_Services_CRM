import type { Service } from '../types/serviceTypes'
import { requiredText, type FormErrors } from './sharedValidator'

/** What the inputs hold, not what the API receives. */
export interface LossReasonForm {
  name: string
  /** null = all services. */
  service: Pick<Service, 'service_id' | 'name'> | null
  is_active: boolean
}

export function validateLossReason(form: LossReasonForm): FormErrors<LossReasonForm> {
  return { name: requiredText(form.name, 'Reason', 150) }
}
