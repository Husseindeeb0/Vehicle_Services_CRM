import { useState } from 'react'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { formatAmount } from '../../../helpers/amounts'
import { formatPlate } from '../../../helpers/vehicles'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { Service } from '../../../types/serviceTypes'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'
import StatusBadge from '../StatusesComponents/StatusBadge'
import ClientReportFilters from './ClientReportFilters'

export default function ClientReportLeads({ clientId }: { clientId: number }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [statusId, setStatusId] = useState<number | null>(null)
  const [service, setService] = useState<Service | null>(null)
  const { data: statuses = [] } = useGetStatusesQuery('lead')
  const { data, error, isFetching } = useGetLeadsQuery({ page, client_id: clientId, search: search || undefined, status_id: statusId ?? undefined, service_id: service?.service_id })

  return (
    <section aria-label="Leads">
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
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No leads found for this client.">
        {(leads) => (
          <Table columns={['Lead', 'Service', 'Vehicle', 'Amount', 'Status', 'Due date']}>
            {leads.map((lead) => (
              <tr key={lead.lead_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold">#{lead.lead_id}</td>
                <td className="px-4 py-3">
                  {lead.service.name}
                  {lead.sub_service && ` (${lead.sub_service.name})`}
                </td>
                <td className="px-4 py-3">{lead.vehicle ? formatPlate(lead.vehicle) : '—'}</td>
                <td className="px-4 py-3">{formatAmount(lead.amount)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-4 py-3" data-label="Due:">
                  {lead.due_date ?? '—'}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </PagedList>
    </section>
  )
}
