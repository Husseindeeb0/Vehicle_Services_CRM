import type { Client, StoreClientPayload } from '../clients/clientApi'

/** The values of the client inputs. */
export interface ClientForm {
  full_name: string
  phone: string
  email: string
  address: string
  /** null = the default status. */
  status_id: number | null
  follow_up_date: string
  notes: string
}

export function getClientForm(client: Client | null): ClientForm {
  return {
    full_name: client?.full_name ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    address: client?.address ?? '',
    status_id: client?.status_id ?? null,
    follow_up_date: client?.follow_up_date?.slice(0, 10) ?? '',
    notes: client?.notes ?? '',
  }
}

export function getClientPayload(form: ClientForm, statusId: number): StoreClientPayload {
  return {
    full_name: form.full_name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim() || null,
    address: form.address.trim() || null,
    status_id: statusId,
    follow_up_date: form.follow_up_date || null,
    notes: form.notes.trim() || null,
  }
}
