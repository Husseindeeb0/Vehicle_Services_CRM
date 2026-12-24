import type { ClientAndService, RecordStatus } from './leadTypes'
import type { PageQuery } from './sharedTypes'

/** Created only by converting a lead, and never deleted. */
export interface Deal extends ClientAndService {
  deal_id: number
  lead_id: number
  status: RecordStatus
  /** Only a cancelled deal has one. */
  cancel_reason: string | null
  /** US dollars as text, such as "150.00", so no cents are lost. */
  amount: string | null
  is_invoice_sent: boolean
  /** Set by the backend when the invoice is ticked. */
  invoice_sent_at: string | null
  /** 2026-12-25. */
  expires_at: string | null
  notes: string | null
  created_at: string
}

export interface DealsQuery extends PageQuery {
  client_id?: number
  service_id?: number
  status_id?: number
  is_invoice_sent?: boolean
}

/** PATCH: only the fields sent change. */
export interface UpdateDealRequest {
  deal_id: number
  status_id?: number
  /** Required for the cancelled status, refused for every other one. */
  cancel_reason?: string | null
  amount?: string | null
  is_invoice_sent?: boolean
  expires_at?: string | null
  notes?: string | null
}
