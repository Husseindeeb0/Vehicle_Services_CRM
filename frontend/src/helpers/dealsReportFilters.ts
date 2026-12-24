import type { Client } from '../clients/clientApi'
import type { DealDateType, DealsReportQuery } from '../types/reportTypes'
import type { Service } from '../types/serviceTypes'

/** What the filters hold. null or empty = no filter. */
export interface DealsReportFilters {
  date_type: DealDateType
  date_from: string
  date_to: string
  client: Client | null
  service: Service | null
  status_id: number | null
  is_invoice_sent: boolean | null
}

export const EMPTY_DEALS_REPORT_FILTERS: DealsReportFilters = {
  date_type: 'deal',
  date_from: '',
  date_to: '',
  client: null,
  service: null,
  status_id: null,
  is_invoice_sent: null,
}

/** While the year is typed, the field already holds years such as 0002 and 0020: not a date yet. */
function getFullDate(input: string): string | undefined {
  return input >= '1900' ? input : undefined
}

export function getDealsReportQuery(filters: DealsReportFilters): DealsReportQuery {
  const date_from = getFullDate(filters.date_from)
  const date_to = getFullDate(filters.date_to)

  return {
    // Without a date it changes nothing, so changing it does not send a request.
    date_type: date_from || date_to ? filters.date_type : undefined,
    date_from,
    date_to,
    client_id: filters.client?.client_id,
    service_id: filters.service?.service_id,
    status_id: filters.status_id ?? undefined,
    is_invoice_sent: filters.is_invoice_sent ?? undefined,
  }
}
