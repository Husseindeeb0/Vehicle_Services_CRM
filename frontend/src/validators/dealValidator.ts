import { optionalAmount, optionalText, requiredText, type FormErrors } from './sharedValidator'

/** What the inputs hold, not what the API receives. */
export interface DealForm {
  status_id: number
  cancel_reason: string
  amount: string
  is_invoice_sent: boolean
  expires_at: string
  notes: string
}

export function validateCancelReason(reason: string): string | undefined {
  return requiredText(reason, 'The reason', 500)
}

export function validateDeal(form: DealForm, isCancelled: boolean): FormErrors<DealForm> {
  return {
    cancel_reason: isCancelled ? validateCancelReason(form.cancel_reason) : undefined,
    amount: optionalAmount(form.amount),
    notes: optionalText(form.notes, 'Notes', 2000),
  }
}
