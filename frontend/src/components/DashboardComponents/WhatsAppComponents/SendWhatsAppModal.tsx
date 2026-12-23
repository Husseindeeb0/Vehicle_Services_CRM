import { MessageCircle } from 'lucide-react'
import Modal from '../../common/Modal'
import SendWhatsAppForm, { type SendWhatsAppFormProps } from './SendWhatsAppForm'

/** The window for a WhatsApp message. Used by the clients, client details, reminders and templates pages. */
export default function SendWhatsAppModal({ open, ...props }: SendWhatsAppFormProps & { open: boolean }) {
  return (
    <Modal open={open} onClose={props.onClose} title="Send WhatsApp Message" icon={<MessageCircle size={18} className="text-success" />}>
      <SendWhatsAppForm {...props} />
    </Modal>
  )
}
