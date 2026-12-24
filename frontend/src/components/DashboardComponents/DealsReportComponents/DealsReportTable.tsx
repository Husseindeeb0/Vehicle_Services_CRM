import { useGetDealsReportQuery } from '../../../clients/dealsReportApi'
import type { DealsReportQuery } from '../../../types/reportTypes'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'
import DealReportRow from './DealReportRow'

const COLUMNS = ['Deal', 'Client', 'Service', 'Status', 'Amount', 'Invoice', 'Expires']

interface DealsReportTableProps {
  query: DealsReportQuery
  page: number
  onPageChange: (page: number) => void
}

export default function DealsReportTable({ query, page, onPageChange }: DealsReportTableProps) {
  const { data, error, isFetching } = useGetDealsReportQuery({ ...query, page })

  return (
    <section aria-label="Deals">
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={onPageChange} emptyText="No deals match these filters.">
        {(deals) => (
          <Table columns={COLUMNS}>
            {deals.map((deal) => (
              <DealReportRow key={deal.deal_id} deal={deal} columnCount={COLUMNS.length} />
            ))}
          </Table>
        )}
      </PagedList>
    </section>
  )
}
