import { useGetDealsReportSummaryQuery } from '../../../clients/dealsReportApi'
import { formatAmount } from '../../../helpers/amounts'
import type { DealsReportQuery } from '../../../types/reportTypes'
import StatCard from '../../common/StatCard'

/** The totals of all matching deals. They come from the backend: the table knows only its own page. */
export default function DealsReportSummary({ query }: { query: DealsReportQuery }) {
  // Without a message of its own when it fails: the table below asks with the same filters and shows it.
  const { data } = useGetDealsReportSummaryQuery(query)

  return (
    <div className="mb-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Deals" value={data?.deals_count} />
        <StatCard label="Total amount" value={data && formatAmount(data.total_amount)} />
        <StatCard label="Not invoiced yet" value={data && formatAmount(data.not_invoiced_amount)} />
      </div>
      <p className="mt-2 text-xs text-muted">Cancelled deals are counted, but their money is not part of the amounts.</p>
    </div>
  )
}
