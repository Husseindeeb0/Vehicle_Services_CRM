import type { Vehicle } from '../clients/clientApi'
import type { Deal } from './dealTypes'
import type { PageQuery } from './sharedTypes'

/** deal = the day the lead was converted. */
export type DealDateType = 'deal' | 'expiry' | 'invoice'

/** The list, the totals and the Excel file take the same filters. Left out = no filter. */
export interface DealsReportQuery {
  /** Which date date_from and date_to are about. */
  date_type?: DealDateType
  /** 2026-12-25. Both days are included. */
  date_from?: string
  date_to?: string
  client_id?: number
  service_id?: number
  status_id?: number
  is_invoice_sent?: boolean
}

export interface DealReportItem extends Deal {
  client: Deal['client'] & { email: string | null }
  vehicle: (NonNullable<Deal['vehicle']> & Pick<Vehicle, 'make' | 'model' | 'year'>) | null
  /** When the lead was added. created_at is when it became a deal. */
  lead_created_at: string
}

/** Of all matching deals, not only of one page. US dollars as text. Cancelled deals count only in deals_count. */
export interface DealsReportSummary {
  deals_count: number
  total_amount: string
  not_invoiced_amount: string
}

export interface ClientServicesQuery extends PageQuery {
  client_id: number
  service_id?: number
}

/** A service one client asked for, with the numbers of all its leads and deals. */
export interface ClientServiceItem {
  service_id: number
  name: string
  leads_count: number
  deals_count: number
  /** The day of the newest lead or deal: 2026-12-25. */
  last_activity_on: string
}
