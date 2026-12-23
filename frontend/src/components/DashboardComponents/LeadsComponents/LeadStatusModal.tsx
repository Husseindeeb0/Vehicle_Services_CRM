import { useState } from 'react'
import { useUpdateLeadMutation } from '../../../clients/leadApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { Lead } from '../../../types/leadTypes'
import type { Status } from '../../../types/statusTypes'
import FormField from '../../common/FormField'
import Modal from '../../common/Modal'
import LossReasonSelect from '../LossReasonsComponents/LossReasonSelect'
import StatusChangeForm from './StatusChangeForm'

interface LeadStatusChange {
  lead: Lead
  /** The one the admin chose in the table. */
  status: Status
}

interface LeadStatusModalProps {
  /** null = closed. */
  change: LeadStatusChange | null
  onClose: () => void
}

/** Confirms a new status for a lead. For lost, it also asks for the reason. */
export default function LeadStatusModal({ change, onClose }: LeadStatusModalProps) {
  return (
    <Modal open={change !== null} onClose={onClose} title="Change the status?">
      {change && <LeadStatusBody {...change} onClose={onClose} />}
    </Modal>
  )
}

function LeadStatusBody({ lead, status, onClose }: LeadStatusChange & { onClose: () => void }) {
  const [lossReason, setLossReason] = useState<Lead['loss_reason']>(null)
  const [error, setError] = useState<string>()
  const [updateLead, { isLoading: isSaving }] = useUpdateLeadMutation()
  const isLost = status.system_key === 'lost'

  const handleSubmit = async () => {
    if (isLost && lossReason === null) {
      setError('Choose the reason why this lead was lost.')
      return
    }

    try {
      await updateLead({ lead_id: lead.lead_id, status_id: status.status_id, loss_reason_id: isLost ? lossReason?.loss_reason_id : undefined }).unwrap()
      showSuccess(isLost ? 'Lead marked as lost: it is now with the closed leads' : `Status changed to "${status.name}"`)
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <StatusChangeForm record={lead} newStatus={status} isSaving={isSaving} onSubmit={handleSubmit} onCancel={onClose}>
      {isLost && (
        <FormField label="Why was it lost? *" error={error} isGroup>
          <LossReasonSelect serviceId={lead.service.service_id} value={lossReason} onChange={setLossReason} />
        </FormField>
      )}
    </StatusChangeForm>
  )
}
