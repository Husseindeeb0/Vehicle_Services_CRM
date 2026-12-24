import type { Vehicle } from '../clients/clientApi'
import type { PageQuery } from './sharedTypes'
import type { Status } from './statusTypes'

/** Who a lead or deal is for and what they want. A deal gets these from its lead. */
export interface ClientAndService {
  client: { client_id: number; full_name: string; phone: string }
  /** null = not about one vehicle. */
  vehicle: Pick<Vehicle, 'vehicle_id' | 'plate_code' | 'plate_number'> | null
  service: { service_id: number; name: string }
  sub_service: { sub_service_id: number; name: string } | null
}

export type RecordStatus = Pick<Status, 'status_id' | 'name' | 'color' | 'system_key'>

export interface Lead extends ClientAndService {
  lead_id: number
  status: RecordStatus
  /** Only a lost lead has one. */
  loss_reason: { loss_reason_id: number; name: string } | null
  /** US dollars as text, such as "150.00", so no cents are lost. */
  amount: string | null
  /** 2026-12-25. */
  due_date: string | null
  /** Still open after its due date. */
  is_overdue: boolean
  /** null = open. Set when the lead is won or lost. */
  closed_at: string | null
  notes: string | null
  /** Set once the lead was converted. */
  deal_id: number | null
  created_at: string
}

export interface LeadsQuery extends PageQuery {
  client_id?: number
  service_id?: number
  status_id?: number
  /** false = closed: won or lost. Left out: all leads. */
  is_open?: boolean
  /** Only true: open leads whose due date has passed. */
  overdue?: true
}

export interface CreateLeadRequest {
  client_id: number
  vehicle_id: number | null
  service_id: number
  sub_service_id: number | null
  status_id: number
  /** Required for the lost status, refused for every other one. */
  loss_reason_id: number | null
  amount: string | null
  due_date: string | null
  notes: string | null
}

/** PATCH: only the fields sent change. The client never changes. */
export interface UpdateLeadRequest extends Partial<Omit<CreateLeadRequest, 'client_id'>> {
  lead_id: number
}
