import { useState } from 'react'
import { useDeleteClientMutation, useGetClientsQuery, type Client } from '../../../clients/clientApi'
import { confirmAction, showError } from '../../../helpers/alerts'
import { useArchiveClient } from '../../../hooks/useArchiveClient'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import { getErrorMessage } from '../../../store'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'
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
  const [deleteClient] = useDeleteClientMutation()
  const [whatsAppClient, setWhatsAppClient] = useState<Client | null>(null)

  const handleDelete = async (client: Client) => {
    const confirmed = await confirmAction({
      title: 'Delete Client',
      message: `Permanently delete "${client.full_name}"? Clients with related leads, vehicles, reminders, or messages cannot be deleted and must be archived instead.`,
      confirmLabel: 'Delete Client',
    })
    if (!confirmed) {
      return
    }

    try {
      await deleteClient(client.client_id).unwrap()
    } catch (err) {
      showError(getErrorMessage(err))
    }
  }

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
          <Table columns={['Client', 'Phone', 'Vehicle', 'Status', 'Follow-up', 'Actions']}>
            {clients.map((client) => (
              <ClientRow
                key={client.client_id}
                client={client}
                onEdit={() => onEdit(client)}
                onWhatsApp={() => setWhatsAppClient(client)}
                onArchive={() => archive(client)}
                onDelete={() => void handleDelete(client)}
              />
            ))}
          </Table>
        )}
      </PagedList>

      <SendWhatsAppModal open={whatsAppClient !== null} onClose={() => setWhatsAppClient(null)} client={whatsAppClient} />
    </section>
  )
}
