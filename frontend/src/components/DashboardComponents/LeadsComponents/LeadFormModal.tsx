import { useGetStatusesQuery } from '../../../clients/statusApi'
import { getErrorMessage } from '../../../store'
import type { Lead } from '../../../types/leadTypes'
import FormError from '../../common/FormError'
import Loader from '../../common/Loader'
import Modal from '../../common/Modal'
import LeadForm from './LeadForm'
import WonLeadForm from './WonLeadForm'

interface LeadFormModalProps {
  open: boolean
  /** null = add, a lead = edit it. */
  lead: Lead | null
  onClose: () => void
}

export default function LeadFormModal({ open, lead, onClose }: LeadFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} size="wide" title={lead ? 'Edit lead' : 'Add lead'}>
      {lead?.status.system_key === 'won' ? <WonLeadForm lead={lead} onClose={onClose} /> : <LeadFormBody lead={lead} onClose={onClose} />}
    </Modal>
  )
}

/** The form starts with the default status, so the statuses load first. */
function LeadFormBody({ lead, onClose }: Omit<LeadFormModalProps, 'open'>) {
  const { data: statuses, error } = useGetStatusesQuery('lead')

  if (error) {
    return <FormError message={getErrorMessage(error)} />
  }
  if (!statuses) {
    return <Loader layout="small" />
  }

  return <LeadForm lead={lead} statuses={statuses} onClose={onClose} />
}
