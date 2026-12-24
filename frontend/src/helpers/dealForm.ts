import type { Deal, UpdateDealRequest } from '../types/dealTypes'
import type { DealForm } from '../validators/dealValidator'
import { toAmount } from './amounts'

export function getDealForm(deal: Deal): DealForm {
  return {
    status_id: deal.status.status_id,
    cancel_reason: deal.cancel_reason ?? '',
    amount: deal.amount ?? '',
    is_invoice_sent: deal.is_invoice_sent,
    expires_at: deal.expires_at ?? '',
    notes: deal.notes ?? '',
  }
}

export function getDealPayload(form: DealForm): Omit<UpdateDealRequest, 'deal_id'> {
  return {
    status_id: form.status_id,
    cancel_reason: form.cancel_reason.trim() || null,
    amount: toAmount(form.amount),
    is_invoice_sent: form.is_invoice_sent,
    expires_at: form.expires_at || null,
    notes: form.notes.trim() || null,
  }
}
