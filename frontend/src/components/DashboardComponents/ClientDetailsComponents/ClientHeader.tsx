import { useState } from 'react'
import { Archive, MessageCircle, Pencil } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Client } from '../../../clients/clientApi'
import { formatDay } from '../../../helpers/dates'
import { useArchiveClient } from '../../../hooks/useArchiveClient'
import Badge from '../../common/Badge'
import Button from '../../common/Button'
import ClientFormModal from '../ClientsComponents/ClientFormModal'

/** The client's name, badges and main buttons. */
export default function ClientHeader({ client, onWhatsApp }: { client: Client; onWhatsApp: () => void }) {
  const navigate = useNavigate()
  const [editOpen, setEditOpen] = useState(false)
  const { archive, isArchiving } = useArchiveClient()

  const handleArchive = async () => {
    if (await archive(client)) {
      navigate('/clients')
    }
  }

  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{client.full_name}</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <Badge>{client.status?.name ?? `Status #${client.status_id}`}</Badge>
          {client.welcome_sent_at && <Badge tone="green">Welcome sent ({formatDay(client.welcome_sent_at)})</Badge>}
          {client.archived_at && <Badge tone="amber">Archived</Badge>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {!client.archived_at && (
          <Button variant="success" onClick={onWhatsApp}>
            <MessageCircle size={15} /> Send WhatsApp
          </Button>
        )}
        <Button variant="secondary" onClick={() => setEditOpen(true)}>
          <Pencil size={15} /> Edit Client
        </Button>
        {!client.archived_at && (
          <Button variant="dangerSoft" disabled={isArchiving} onClick={handleArchive}>
            <Archive size={15} /> {isArchiving ? 'Archiving...' : 'Archive'}
          </Button>
        )}
      </div>
      <ClientFormModal open={editOpen} client={client} onClose={() => setEditOpen(false)} />
    </header>
  )
}
