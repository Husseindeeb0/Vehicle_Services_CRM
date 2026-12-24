import type { ClientAndService, Lead } from '../types/leadTypes'
import { optionalAmount, optionalText, type FormErrors } from './sharedValidator'

/** What the inputs hold, not what the API receives. */
export interface LeadForm extends Pick<Lead, 'loss_reason'> {
  client: ClientAndService['client'] | null
  vehicle: ClientAndService['vehicle']
  service: ClientAndService['service'] | null
  sub_service: ClientAndService['sub_service']
  status_id: number | null
  amount: string
  due_date: string
  notes: string
}

interface LeadRules {
  /** The chosen status is the lost one. */
  isLost: boolean
  /** The chosen service has active sub-services, so one of them must be chosen. */
  needsSubService: boolean
}

export function validateLead(form: LeadForm, { isLost, needsSubService }: LeadRules): FormErrors<LeadForm> {
  return {
    client: form.client === null ? 'Choose a client.' : undefined,
    service: form.service === null ? 'Choose a service.' : undefined,
    sub_service: needsSubService && form.sub_service === null ? 'Choose one of the sub-services.' : undefined,
    status_id: form.status_id === null ? 'Choose a status.' : undefined,
    loss_reason: isLost && form.loss_reason === null ? 'Choose the reason why this lead was lost.' : undefined,
    amount: optionalAmount(form.amount),
    notes: optionalText(form.notes, 'Notes', 2000),
  }
}
