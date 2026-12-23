import { useGetDealQuery } from '../../../clients/dealApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { getErrorMessage } from '../../../store'
import FormError from '../../common/FormError'
import Loader from '../../common/Loader'
import Modal from '../../common/Modal'
import DealForm from './DealForm'

interface DealFormModalProps {
  /** null = closed. */
  dealId: number | null
  onClose: () => void
}

/** Edits a deal. Opened by its ID, because the leads page also opens the deal of a won lead. */
export default function DealFormModal({ dealId, onClose }: DealFormModalProps) {
  return (
    <Modal open={dealId !== null} onClose={onClose} size="wide" title="Edit deal">
      {dealId !== null && <DealFormBody dealId={dealId} onClose={onClose} />}
    </Modal>
  )
}

function DealFormBody({ dealId, onClose }: { dealId: number; onClose: () => void }) {
  const { data: deal, error: dealError } = useGetDealQuery(dealId)
  const { data: statuses, error: statusesError } = useGetStatusesQuery('deal')

  const error = dealError ?? statusesError
  if (error) {
    return <FormError message={getErrorMessage(error)} />
  }
  if (!deal || !statuses) {
    return <Loader layout="small" />
  }

  return <DealForm deal={deal} statuses={statuses} onClose={onClose} />
}
