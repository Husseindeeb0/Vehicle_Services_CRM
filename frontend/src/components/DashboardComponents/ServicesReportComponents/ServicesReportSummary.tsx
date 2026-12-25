import { useGetServicesReportQuery } from '../../../clients/servicesReportApi'
import { SERVICES_REPORT_RECORDS } from '../../../constants/servicesReportRecords'
import { formatAmount } from '../../../helpers/amounts'
import type { ServicesReportQuery } from '../../../types/reportTypes'
import StatCard from '../../common/StatCard'

/** The totals, and the services that lead in each of them. */
export default function ServicesReportSummary({ query }: { query: ServicesReportQuery }) {
  // Without a message of its own when it fails: the chart below asks with the same filters and shows it.
  const { data, isError } = useGetServicesReportQuery(query)
  const report = isError ? undefined : data
  const { countLabel, amountLabel } = SERVICES_REPORT_RECORDS[query.records]
  // The services come with the most money first.
  const mostMoney = report?.services.find((service) => Number(service.amount) > 0)
  const mostRecords = report?.services.reduce((most, service) => (service.count > most.count ? service : most), report.services[0])

  return (
    <div className={`mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 ${query.service_id ? '' : 'xl:grid-cols-4'}`}>
      <StatCard label={countLabel} value={report?.count} />
      <StatCard label={amountLabel} value={report && formatAmount(report.amount)} />
      {/* With one service there is nothing to compare. */}
      {!query.service_id && (
        <>
          <StatCard label={`Most ${countLabel.toLowerCase()}`} value={mostRecords?.count ? mostRecords.name : undefined} />
          <StatCard label={`Highest ${amountLabel.toLowerCase()}`} value={mostMoney?.name} />
        </>
      )}
    </div>
  )
}
