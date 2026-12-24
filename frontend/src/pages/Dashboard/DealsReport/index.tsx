import { useState } from 'react'
import ListMessage from '../../../components/common/ListMessage'
import PageHeader from '../../../components/common/PageHeader'
import DealsReportFilters from '../../../components/DashboardComponents/DealsReportComponents/DealsReportFilters'
import DealsReportSummary from '../../../components/DashboardComponents/DealsReportComponents/DealsReportSummary'
import DealsReportTable from '../../../components/DashboardComponents/DealsReportComponents/DealsReportTable'
import ExportDealsButton from '../../../components/DashboardComponents/DealsReportComponents/ExportDealsButton'
import { EMPTY_DEALS_REPORT_FILTERS, getDealsReportQuery } from '../../../helpers/dealsReportFilters'

/** Every detail of the deals. The totals, the table and the Excel file use the same filters. */
export default function DealsReportPage() {
  const [filters, setFilters] = useState(EMPTY_DEALS_REPORT_FILTERS)
  const [page, setPage] = useState(1)
  const query = getDealsReportQuery(filters)
  const isRangeWrong = query.date_from !== undefined && query.date_to !== undefined && query.date_from > query.date_to

  return (
    <>
      <PageHeader
        title="Deals report"
        description="All the details of the deals. The Excel file has every deal that matches the filters, from all pages."
        action={<ExportDealsButton query={query} disabled={isRangeWrong} />}
      />
      <DealsReportFilters
        filters={filters}
        onChange={(changed) => {
          setFilters(changed)
          setPage(1)
        }}
      />
      {isRangeWrong ? (
        <ListMessage isError>The &quot;to&quot; date must be the same as the &quot;from&quot; date or after it.</ListMessage>
      ) : (
        <>
          <DealsReportSummary query={query} />
          <DealsReportTable query={query} page={page} onPageChange={setPage} />
        </>
      )}
    </>
  )
}
