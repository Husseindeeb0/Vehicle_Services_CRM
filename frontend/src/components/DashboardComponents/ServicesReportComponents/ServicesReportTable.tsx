import { useGetServicesReportQuery } from '../../../clients/servicesReportApi'
import { SERVICES_REPORT_RECORDS } from '../../../constants/servicesReportRecords'
import { formatAmount } from '../../../helpers/amounts'
import type { ServicesReportQuery } from '../../../types/reportTypes'
import Table from '../../common/Table'

/** One row for each service, the one with the most money first. Not in pages: it is the short list of the services. */
export default function ServicesReportTable({ query }: { query: ServicesReportQuery }) {
  // Loading and errors are shown by the chart above, which asks with the same filters.
  const { data, isError, isFetching } = useGetServicesReportQuery(query)
  const { countLabel, amountLabel } = SERVICES_REPORT_RECORDS[query.records]

  if (!data || isError) {
    return null
  }

  const total = Number(data.amount)

  return (
    <section aria-label="Services" className={`overflow-hidden rounded-xl border border-line bg-surface shadow-sm transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
      <Table columns={['Service', countLabel, amountLabel, `Share of ${amountLabel.toLowerCase()}`]}>
        {data.services.map((service) => (
          <tr key={service.service_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
            <td className="px-4 py-3 font-semibold">{service.name}</td>
            <td className="px-4 py-3" data-label={`${countLabel}:`}>
              {service.count}
            </td>
            <td className="px-4 py-3" data-label={`${amountLabel}:`}>
              {formatAmount(service.amount)}
            </td>
            <td className="px-4 py-3" data-label="Share:">
              {total > 0 ? `${((Number(service.amount) / total) * 100).toFixed(1)}%` : '—'}
            </td>
          </tr>
        ))}
      </Table>
    </section>
  )
}
