import type { FormEvent, ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import type { ClientAndService, RecordStatus } from '../../../types/leadTypes'
import type { Status } from '../../../types/statusTypes'
import FormActions from '../../common/FormActions'
import StatusBadge from '../StatusesComponents/StatusBadge'
import RecordSummary from './RecordSummary'

interface StatusChangeFormProps {
  record: ClientAndService & { status: RecordStatus }
  newStatus: Status
  isSaving: boolean
  onSubmit: () => void
  onCancel: () => void
  /** The reason, for a status that needs one. */
  children?: ReactNode
}

/** Asks before a status chosen in the table is saved, so a wrong click changes nothing. */
export default function StatusChangeForm({ record, newStatus, isSaving, onSubmit, onCancel, children }: StatusChangeFormProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <RecordSummary record={record} />
      <p className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={record.status} />
        <ArrowRight size={16} aria-label="becomes" className="text-muted" />
        <StatusBadge status={newStatus} />
      </p>
      {children}
      <FormActions isSaving={isSaving} saveLabel="Change status" onCancel={onCancel} />
    </form>
  )
}
