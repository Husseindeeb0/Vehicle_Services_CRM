import type { ServicesReportQuery, ServicesReportRecords } from '../types/reportTypes'
import type { Service } from '../types/serviceTypes'

export interface ServicesReportFilters {
  records: ServicesReportRecords
  period: 'month' | 'year'
  /** 2026-12 */
  from: string
  to: string
  /** null = all services. */
  service: Service | null
}

function toMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** The successful deals of the last 12 months, this one included. */
export function getDefaultServicesReportFilters(): ServicesReportFilters {
  const today = new Date()

  return {
    records: 'successful_deals',
    period: 'month',
    from: toMonth(new Date(today.getFullYear(), today.getMonth() - 11, 1)),
    to: toMonth(today),
    service: null,
  }
}

export function getServicesReportQuery({ service, ...filters }: ServicesReportFilters): ServicesReportQuery {
  return { ...filters, service_id: service?.service_id }
}
