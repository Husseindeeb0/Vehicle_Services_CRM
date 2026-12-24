import { useState } from 'react'
import { useUpdateDealMutation } from '../../../clients/dealApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { Deal } from '../../../types/dealTypes'
import type { Status } from '../../../types/statusTypes'
import { validateCancelReason } from '../../../validators/dealValidator'
import FormField from '../../common/FormField'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import StatusChangeForm from '../LeadsComponents/StatusChangeForm'

interface DealStatusChange {
  deal: Deal
  /** The one the admin chose in the table. */
  status: Status
}

interface DealStatusModalProps {
  /** null = closed. */
  change: DealStatusChange | null
  onClose: () => void
}

/** Confirms a new status for a deal. For cancelled, it also asks for the reason. */
export default function DealStatusModal({ change, onClose }: DealStatusModalProps) {
  return (
    <Modal open={change !== null} onClose={onClose} title="Change the status?">
      {change && <DealStatusBody {...change} onClose={onClose} />}
    </Modal>
  )
}

function DealStatusBody({ deal, status, onClose }: DealStatusChange & { onClose: () => void }) {
  const [cancelReason, setCancelReason] = useState('')
  const [error, setError] = useState<string>()
  const [updateDeal, { isLoading: isSaving }] = useUpdateDealMutation()
  const isCancelled = status.system_key === 'cancelled'

  const handleSubmit = async () => {
    const found = isCancelled ? validateCancelReason(cancelReason) : undefined
    setError(found)
    if (found) {
      return
    }

    try {
      await updateDeal({ deal_id: deal.deal_id, status_id: status.status_id, cancel_reason: isCancelled ? cancelReason.trim() : undefined }).unwrap()
      showSuccess(`Status changed to "${status.name}"`)
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <StatusChangeForm record={deal} newStatus={status} isSaving={isSaving} onSubmit={handleSubmit} onCancel={onClose}>
      {isCancelled && (
        <FormField label="Why was it cancelled? *" error={error}>
          <Textarea rows={2} aria-invalid={Boolean(error)} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
        </FormField>
      )}
    </StatusChangeForm>
  )
}
