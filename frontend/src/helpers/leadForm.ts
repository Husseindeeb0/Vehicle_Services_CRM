import type { CreateLeadRequest, Lead } from '../types/leadTypes'
import type { LeadForm } from '../validators/leadValidator'
import { toAmount } from './amounts'

/** null = a new lead, which starts with the default status. */
export function getLeadForm(lead: Lead | null, defaultStatusId: number | null): LeadForm {
  return {
    client: lead?.client ?? null,
    vehicle: lead?.vehicle ?? null,
    service: lead?.service ?? null,
    sub_service: lead?.sub_service ?? null,
    status_id: lead?.status.status_id ?? defaultStatusId,
    loss_reason: lead?.loss_reason ?? null,
    amount: lead?.amount ?? '',
    due_date: lead?.due_date ?? '',
    notes: lead?.notes ?? '',
  }
}

/** Everything except the client, which is only sent with a new lead. */
export function getLeadPayload(form: LeadForm, serviceId: number, statusId: number): Omit<CreateLeadRequest, 'client_id'> {
  return {
    vehicle_id: form.vehicle?.vehicle_id ?? null,
    service_id: serviceId,
    sub_service_id: form.sub_service?.sub_service_id ?? null,
    status_id: statusId,
    loss_reason_id: form.loss_reason?.loss_reason_id ?? null,
    amount: toAmount(form.amount),
    due_date: form.due_date || null,
    notes: form.notes.trim() || null,
  }
}
