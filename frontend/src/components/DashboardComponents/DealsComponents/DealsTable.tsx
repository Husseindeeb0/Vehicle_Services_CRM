import { useState } from 'react'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { Deal } from '../../../types/dealTypes'
import type { Service } from '../../../types/serviceTypes'
import type { Status } from '../../../types/statusTypes'
import PagedList from '../../common/PagedList'
import Select from '../../common/Select'
import TableHead from '../../common/TableHead'
import RecordFilters from '../LeadsComponents/RecordFilters'
import RecordWhatsAppModal from '../WhatsAppComponents/RecordWhatsAppModal'
import DealFormModal from './DealFormModal'
import DealRow from './DealRow'
import DealStatusModal from './DealStatusModal'

export default function DealsTable() {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [service, setService] = useState<Service | null>(null)
  const [statusId, setStatusId] = useState<number | null>(null)
  // null = no filter.
  const [isInvoiceSent, setIsInvoiceSent] = useState<boolean | null>(null)
  // The windows that a row opens. null = closed.
  const [messageFor, setMessageFor] = useState<Deal | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [statusChange, setStatusChange] = useState<{ deal: Deal; status: Status } | null>(null)
  const { data: statuses = [] } = useGetStatusesQuery('deal')
  const { data, error, isFetching } = useGetDealsQuery({
    page,
    search: search || undefined,
    service_id: service?.service_id,
    status_id: statusId ?? undefined,
    is_invoice_sent: isInvoiceSent ?? undefined,
  })
  const isFiltered = search !== '' || service !== null || statusId !== null || isInvoiceSent !== null

  return (
    <section aria-label="Deals">
      <RecordFilters
        type="deal"
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        service={service}
        onServiceChange={(chosen) => {
          setService(chosen)
          setPage(1)
        }}
        statuses={statuses}
        statusId={statusId}
        onStatusChange={(chosen) => {
          setStatusId(chosen)
          setPage(1)
        }}
      >
        <Select
          aria-label="Invoice"
          className="sm:max-w-44"
          value={isInvoiceSent === null ? '' : String(isInvoiceSent)}
          onChange={(event) => {
            setIsInvoiceSent(event.target.value === '' ? null : event.target.value === 'true')
            setPage(1)
          }}
        >
          <option value="">Any invoice</option>
          <option value="true">Invoice sent</option>
          <option value="false">Invoice not sent</option>
        </Select>
      </RecordFilters>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText={isFiltered ? 'Nothing found.' : 'No deals yet. Convert a lead to get the first one.'}>
        {(deals) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Client', 'Vehicle', 'Service', 'Status', 'Amount', 'Invoice', 'Expires', 'Actions']} />
            <tbody>
              {deals.map((deal) => (
                <DealRow key={deal.deal_id} deal={deal} statuses={statuses} onStatusChange={(status) => setStatusChange({ deal, status })} onEdit={() => setEditingId(deal.deal_id)} onWhatsApp={() => setMessageFor(deal)} />
              ))}
            </tbody>
          </table>
        )}
      </PagedList>

      <RecordWhatsAppModal
        record={messageFor && { clientId: messageFor.client.client_id, leadId: messageFor.lead_id, dealId: messageFor.deal_id }}
        purpose="reminder"
        onClose={() => setMessageFor(null)}
      />
      <DealStatusModal change={statusChange} onClose={() => setStatusChange(null)} />
      <DealFormModal dealId={editingId} onClose={() => setEditingId(null)} />
    </section>
  )
}
