import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import DeleteStatusModal from '../../../components/DashboardComponents/StatusesComponents/DeleteStatusModal'
import StatusesTable from '../../../components/DashboardComponents/StatusesComponents/StatusesTable'
import StatusFormModal from '../../../components/DashboardComponents/StatusesComponents/StatusFormModal'
import StatusTypeTabs from '../../../components/DashboardComponents/StatusesComponents/StatusTypeTabs'
import { isStatusType } from '../../../components/DashboardComponents/StatusesComponents/statusTypeLabels'
import Button from '../../../components/Shared/Button'
import PageHeader from '../../../components/Shared/PageHeader'
import type { Status, StatusType } from '../../../types/statusTypes'

/** Settings: client, lead and deal statuses. */
export default function StatusesPage() {
  // In the address (?type=lead), so reloading the page or sharing it keeps the same tab.
  const [searchParams, setSearchParams] = useSearchParams()
  const typeParam = searchParams.get('type')
  const type = isStatusType(typeParam) ? typeParam : 'client'
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Status | null>(null)
  const [deleting, setDeleting] = useState<Status | null>(null)

  const showType = (newType: StatusType) => setSearchParams({ type: newType }, { replace: true })

  const openForm = (status: Status | null) => {
    setEditing(status)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Statuses"
        description="The stages that clients, leads and deals go through."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add status
          </Button>
        }
      />
      <StatusTypeTabs type={type} onChange={showType} />
      <StatusesTable type={type} onEdit={openForm} onDelete={setDeleting} />
      <StatusFormModal open={formOpen} status={editing} type={type} onClose={() => setFormOpen(false)} onAdded={showType} />
      <DeleteStatusModal status={deleting} onClose={() => setDeleting(null)} />
    </>
  )
}
