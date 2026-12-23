import { useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import LossReasonFormModal from '../../../components/DashboardComponents/LossReasonsComponents/LossReasonFormModal'
import LossReasonsTable from '../../../components/DashboardComponents/LossReasonsComponents/LossReasonsTable'
import type { LossReason } from '../../../types/lossReasonTypes'

/** Settings: the reasons to choose from when a lead is lost. */
export default function LossReasonsPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<LossReason | null>(null)

  const openForm = (lossReason: LossReason | null) => {
    setEditing(lossReason)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Loss reasons"
        description="Why a lead was lost. One of these is chosen every time a lead is marked as lost."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add reason
          </Button>
        }
      />
      <LossReasonsTable onEdit={openForm} />
      <LossReasonFormModal open={formOpen} lossReason={editing} onClose={() => setFormOpen(false)} />
    </>
  )
}
