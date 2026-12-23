import { useState } from 'react'
import { useGetClientsQuery, type Client } from '../../../clients/clientApi'
import { useArchiveClient } from '../../../hooks/useArchiveClient'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import TableHead from '../../common/TableHead'
import SendWhatsAppModal from '../WhatsAppComponents/SendWhatsAppModal'
import ClientRow from './ClientRow'

interface ClientsTableProps {
  showArchived: boolean
  onShowArchivedChange: (show: boolean) => void
  onEdit: (client: Client) => void
}

export default function ClientsTable({ showArchived, onShowArchivedChange, onEdit }: ClientsTableProps) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const { data, error, isFetching } = useGetClientsQuery({ page, search: search || undefined, include_archived: showArchived || undefined })
  const { archive } = useArchiveClient()
  const [whatsAppClient, setWhatsAppClient] = useState<Client | null>(null)

  return (
    <section aria-label="Clients">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3.5">
        <Input
          type="search"
          aria-label="Search clients"
          placeholder="Search by name, phone, email, or plate..."
          className="sm:max-w-96"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium select-none">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={showArchived}
            onChange={(event) => {
              onShowArchivedChange(event.target.checked)
              setPage(1)
            }}
          />
          Show Archived
        </label>
      </div>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No clients found.">
        {(clients) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Client', 'Phone', 'Vehicle', 'Status', 'Follow-up', 'Actions']} />
            <tbody>
              {clients.map((client) => (
                <ClientRow key={client.client_id} client={client} onEdit={() => onEdit(client)} onWhatsApp={() => setWhatsAppClient(client)} onArchive={() => archive(client)} />
              ))}
            </tbody>
          </table>
        )}
      </PagedList>

      <SendWhatsAppModal
        open={whatsAppClient !== null}
        onClose={() => setWhatsAppClient(null)}
        client={whatsAppClient}
        initialPurpose={whatsAppClient?.welcome_sent_at ? 'follow_up' : 'welcome'}
      />
    </section>
  )
}
