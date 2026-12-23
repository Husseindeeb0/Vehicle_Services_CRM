import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Client } from '../../../clients/clientApi'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import ClientFormModal from '../../../components/DashboardComponents/ClientsComponents/ClientFormModal'
import ClientStats from '../../../components/DashboardComponents/ClientsComponents/ClientStats'
import ClientsTable from '../../../components/DashboardComponents/ClientsComponents/ClientsTable'

export default function ClientsPage() {
  const [showArchived, setShowArchived] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)

  const openForm = (client: Client | null) => {
    setEditing(client)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Clients"
        description="Manage car owners, their vehicles, and follow-ups."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add Client
          </Button>
        }
      />
      <ClientStats showArchived={showArchived} />
      <ClientsTable showArchived={showArchived} onShowArchivedChange={setShowArchived} onEdit={openForm} />
      <ClientFormModal open={formOpen} client={editing} onClose={() => setFormOpen(false)} />
    </>
  )
}
