import { MessageCircle } from 'lucide-react'
import { useGetClientQuery } from '../../../clients/clientApi'
import type { MessagePurpose } from '../../../clients/messageTemplateApi'
import { getErrorMessage } from '../../../store'
import FormError from '../../common/FormError'
import Loader from '../../common/Loader'
import Modal from '../../common/Modal'
import SendWhatsAppForm from './SendWhatsAppForm'

interface WhatsAppRecord {
  clientId: number
  leadId?: number
  dealId?: number
}

interface RecordWhatsAppModalProps {
  /** The lead or deal the message is about. null = closed. */
  record: WhatsAppRecord | null
  purpose: MessagePurpose
  onClose: () => void
}

/** SendWhatsAppModal for a lead or deal: these know only the client's name and phone, so the client loads first. */
export default function RecordWhatsAppModal({ record, purpose, onClose }: RecordWhatsAppModalProps) {
  return (
    <Modal open={record !== null} onClose={onClose} title="Send WhatsApp Message" icon={<MessageCircle size={18} className="text-success" />}>
      {record && <RecordWhatsAppBody record={record} purpose={purpose} onClose={onClose} />}
    </Modal>
  )
}

function RecordWhatsAppBody({ record, purpose, onClose }: RecordWhatsAppModalProps & { record: WhatsAppRecord }) {
  const { data, error } = useGetClientQuery(record.clientId)

  if (error) {
    return <FormError message={getErrorMessage(error)} />
  }
  if (!data) {
    return <Loader layout="small" />
  }

  return <SendWhatsAppForm client={data.data} leadId={record.leadId} dealId={record.dealId} initialPurpose={purpose} onClose={onClose} />
}
