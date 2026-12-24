import { useState } from 'react'
import { useGetClientServicesQuery } from '../../../clients/clientReportApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { Service } from '../../../types/serviceTypes'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'
import ClientReportFilters from './ClientReportFilters'

/** The backend counts all leads and deals of each service: a page of a list knows only its own 10. */
export default function ClientReportServices({ clientId }: { clientId: number }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [service, setService] = useState<Service | null>(null)
  const { data, error, isFetching } = useGetClientServicesQuery({ page, client_id: clientId, search: search || undefined, service_id: service?.service_id })

  return (
    <section aria-label="Services">
      <ClientReportFilters
        searchLabel="Search by service name..."
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        service={service}
        onServiceChange={(chosen) => {
          setService(chosen)
          setPage(1)
        }}
      />
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No services found for this client.">
        {(services) => (
          <Table columns={['Service', 'Leads', 'Deals', 'Last activity']}>
            {services.map((item) => (
              <tr key={item.service_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold">{item.name}</td>
                <td className="px-4 py-3" data-label="Leads:">
                  {item.leads_count}
                </td>
                <td className="px-4 py-3" data-label="Deals:">
                  {item.deals_count}
                </td>
                <td className="px-4 py-3" data-label="Last activity:">
                  {item.last_activity_on}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </PagedList>
    </section>
  )
}
