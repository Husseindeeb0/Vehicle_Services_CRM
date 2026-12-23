import { useState } from 'react'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { Lead } from '../../../types/leadTypes'
import type { Service } from '../../../types/serviceTypes'
import type { Status } from '../../../types/statusTypes'
import PagedList from '../../common/PagedList'
import Select from '../../common/Select'
import TableHead from '../../common/TableHead'
import DealFormModal from '../DealsComponents/DealFormModal'
import RecordWhatsAppModal from '../WhatsAppComponents/RecordWhatsAppModal'
import LeadRow from './LeadRow'
import LeadStatusModal from './LeadStatusModal'
import RecordFilters from './RecordFilters'

type LeadState = 'open' | 'closed' | 'all'

export default function LeadsTable({ onEdit }: { onEdit: (lead: Lead) => void }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [state, setState] = useState<LeadState>('open')
  const [service, setService] = useState<Service | null>(null)
  const [statusId, setStatusId] = useState<number | null>(null)
  const [onlyOverdue, setOnlyOverdue] = useState(false)
  // The windows that a row opens. null = closed.
  const [messageFor, setMessageFor] = useState<Lead | null>(null)
  const [openDealId, setOpenDealId] = useState<number | null>(null)
  const [statusChange, setStatusChange] = useState<{ lead: Lead; status: Status } | null>(null)
  const { data: statuses = [] } = useGetStatusesQuery('lead')
  const { data, error, isFetching } = useGetLeadsQuery({
    page,
    search: search || undefined,
    service_id: service?.service_id,
    status_id: statusId ?? undefined,
    is_open: state === 'all' ? undefined : state === 'open',
    overdue: onlyOverdue || undefined,
  })
  const isFiltered = search !== '' || service !== null || statusId !== null || onlyOverdue

  const getEmptyText = () => {
    if (isFiltered) {
      return 'Nothing found.'
    }

    return { open: 'No open leads. Add one, or choose "All leads" to see the won and lost ones.', closed: 'No won or lost leads yet.', all: 'No leads yet. Add the first one.' }[state]
  }

  return (
    <section aria-label="Leads">
      <RecordFilters
        type="lead"
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        service={service}
        onServiceChange={(chosen) => {
          setService(chosen)
          setPage(1)
        }}
        // Won and lost are the closed statuses. The others would never find a closed lead, and the other way around.
        statuses={statuses.filter((status) => state === 'all' || (status.system_key === null) === (state === 'open'))}
        statusId={statusId}
        onStatusChange={(chosen) => {
          setStatusId(chosen)
          setPage(1)
        }}
      >
        <Select
          aria-label="Show"
          className="sm:max-w-40"
          value={state}
          onChange={(event) => {
            setState(event.target.value as LeadState)
            // These may not fit the new choice, and would then hide every lead.
            setStatusId(null)
            setOnlyOverdue(false)
            setPage(1)
          }}
        >
          <option value="open">Open leads</option>
          <option value="closed">Closed leads</option>
          <option value="all">All leads</option>
        </Select>
        {/* A closed lead is never overdue. */}
        {state !== 'closed' && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium select-none">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={onlyOverdue}
              onChange={(event) => {
                setOnlyOverdue(event.target.checked)
                setPage(1)
              }}
            />
            Overdue only
          </label>
        )}
      </RecordFilters>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText={getEmptyText()}>
        {(leads) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Client', 'Vehicle', 'Service', 'Status', 'Amount', 'Due date', 'Actions']} />
            <tbody>
              {leads.map((lead) => (
                <LeadRow key={lead.lead_id} lead={lead} statuses={statuses} onStatusChange={(status) => setStatusChange({ lead, status })} onEdit={() => onEdit(lead)} onWhatsApp={() => setMessageFor(lead)} onOpenDeal={setOpenDealId} />
              ))}
            </tbody>
          </table>
        )}
      </PagedList>

      <RecordWhatsAppModal record={messageFor && { clientId: messageFor.client.client_id, leadId: messageFor.lead_id }} purpose="follow_up" onClose={() => setMessageFor(null)} />
      <LeadStatusModal change={statusChange} onClose={() => setStatusChange(null)} />
      <DealFormModal dealId={openDealId} onClose={() => setOpenDealId(null)} />
    </section>
  )
}
