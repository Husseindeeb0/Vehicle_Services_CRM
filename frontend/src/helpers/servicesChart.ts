import { CHART_COLORS, OTHER_CHART_COLOR } from '../constants/chartColors'
import type { ServiceReportItem, ServicesReport } from '../types/reportTypes'

export type ChartMeasure = 'count' | 'amount'

/** One color of the chart. */
export interface ChartPart {
  key: string
  name: string
  color: string
}

/** One bar: its period, and the value of every part under the part's key. */
export type ChartBar = { period: string } & Record<string, number | string>

/** Turns the report into bars. Services without any record are left out: they would only fill the legend. */
export function getServicesChart(report: ServicesReport, measure: ChartMeasure): { parts: ChartPart[]; bars: ChartBar[] } {
  // More services than colors: the biggest keep their own, and the rest share one.
  const bySize = [...report.services].sort((a, b) => Number(b[measure]) - Number(a[measure]))
  const colored = bySize.length <= CHART_COLORS.length ? bySize : bySize.slice(0, CHART_COLORS.length - 1)
  const rest = bySize.filter((service) => !colored.includes(service) && service.count > 0)

  const groups: (ChartPart & { services: ServiceReportItem[] })[] = [...colored]
    // By ID and not by size, and before the empty ones are left out: so a service has the same color for deals and leads.
    .sort((a, b) => a.service_id - b.service_id)
    .map((service, index) => ({ key: `service_${service.service_id}`, name: service.name, color: CHART_COLORS[index], services: [service] }))
    .filter((group) => group.services[0].count > 0)
  if (rest.length > 0) {
    groups.push({ key: 'other', name: `Other (${rest.length})`, color: OTHER_CHART_COLOR, services: rest })
  }

  return {
    parts: groups.map(({ key, name, color }) => ({ key, name, color })),
    bars: report.periods.map((period, index) => ({
      period,
      ...Object.fromEntries(groups.map((group) => [group.key, group.services.reduce((sum, service) => sum + Number(service.periods[index][measure]), 0)])),
    })),
  }
}

const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' })

/** "2026-12" becomes "Dec 2026". A year stays as it is. */
export function formatPeriod(period: string): string {
  const [year, month] = period.split('-').map(Number)

  return month ? monthName.format(new Date(year, month - 1, 1)) : period
}
