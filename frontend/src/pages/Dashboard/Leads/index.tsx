import { useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import LeadFormModal from '../../../components/DashboardComponents/LeadsComponents/LeadFormModal'
import LeadsTable from '../../../components/DashboardComponents/LeadsComponents/LeadsTable'
import type { Lead } from '../../../types/leadTypes'

/** All leads: add, edit, mark as lost, convert to a deal. */
export default function LeadsPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Lead | null>(null)

  const openForm = (lead: Lead | null) => {
    setEditing(lead)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Leads"
        description="Clients who are interested in a service. Convert a lead to a deal when the client agrees, or mark it as lost."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add lead
          </Button>
        }
      />
      <LeadsTable onEdit={openForm} />
      <LeadFormModal open={formOpen} lead={editing} onClose={() => setFormOpen(false)} />
    </>
  )
}
