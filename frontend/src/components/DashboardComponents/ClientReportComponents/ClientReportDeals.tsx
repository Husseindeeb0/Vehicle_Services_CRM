import { useState } from 'react'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { formatAmount } from '../../../helpers/amounts'
import { formatPlate } from '../../../helpers/vehicles'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { Service } from '../../../types/serviceTypes'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'
import StatusBadge from '../StatusesComponents/StatusBadge'
import ClientReportFilters from './ClientReportFilters'

export default function ClientReportDeals({ clientId }: { clientId: number }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [statusId, setStatusId] = useState<number | null>(null)
  const [service, setService] = useState<Service | null>(null)
  const { data: statuses = [] } = useGetStatusesQuery('deal')
  const { data, error, isFetching } = useGetDealsQuery({ page, client_id: clientId, search: search || undefined, status_id: statusId ?? undefined, service_id: service?.service_id })

  return (
    <section aria-label="Deals">
      <ClientReportFilters
        searchLabel="Search by plate..."
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        service={service}
        onServiceChange={(chosen) => {
          setService(chosen)
          setPage(1)
        }}
        status={{
          options: statuses,
          value: statusId,
          onChange: (chosen) => {
            setStatusId(chosen)
            setPage(1)
          },
        }}
      />
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No deals found for this client.">
        {(deals) => (
          <Table columns={['Deal', 'Service', 'Vehicle', 'Amount', 'Status', 'Expires']}>
            {deals.map((deal) => (
              <tr key={deal.deal_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold">#{deal.deal_id}</td>
                <td className="px-4 py-3">
                  {deal.service.name}
                  {deal.sub_service && ` (${deal.sub_service.name})`}
                </td>
                <td className="px-4 py-3">{deal.vehicle ? formatPlate(deal.vehicle) : '—'}</td>
                <td className="px-4 py-3">{formatAmount(deal.amount)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={deal.status} />
                </td>
                <td className="px-4 py-3" data-label="Expires:">
                  {deal.expires_at ?? '—'}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </PagedList>
    </section>
  )
}
