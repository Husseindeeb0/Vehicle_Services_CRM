import { ExternalLink, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useUndoWhatsAppMessageMutation, type WhatsAppMessage } from '../../../clients/whatsappMessageApi'
import { formatDateTime } from '../../../helpers/dates'
import { buildWhatsAppUrl } from '../../../helpers/whatsapp'
import { getErrorMessage } from '../../../store'
import { confirmAction, showError } from '../../../helpers/alerts'
import Button from '../../common/Button'
import { buttonClass } from '../../../helpers/buttonClass'

interface MessageCardProps {
  message: WhatsAppMessage
  /** False on the client's own page. */
  showClient: boolean
}

/** A message the admin confirmed as sent. */
export default function MessageCard({ message, showClient }: MessageCardProps) {
  const [undoMessage] = useUndoWhatsAppMessageMutation()
  const clientName = message.client?.full_name ?? `Client #${message.client_id}`

  const handleUndo = async () => {
    const confirmed = await confirmAction({
      title: 'Undo Sent Confirmation',
      message: `Remove this logged WhatsApp message for "${clientName}"?`,
      confirmLabel: 'Undo Confirmation',
    })
    if (!confirmed) {
      return
    }

    try {
      await undoMessage(message.whatsapp_message_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <article className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-surface px-4.5 py-4">
      <div className="flex min-w-55 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {showClient && (
<<<<<<< HEAD
            <Link to={`/reports/clients?client_id=${message.client_id}`} className="font-semibold text-blue-600 hover:underline">
=======
            <Link to={`/reports/clients?client=${message.client_id}`} className="font-semibold text-blue-600 hover:underline">
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
              {clientName}
            </Link>
          )}
          <span>To: {message.phone}</span>
          {message.template && <span>• Template: {message.template.name}</span>}
          {message.created_at && <span>• {formatDateTime(message.created_at)}</span>}
        </div>
        <p className="rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-green-900">{message.body}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <a href={buildWhatsAppUrl(message.phone, message.body)} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'successSoft', size: 'small' })}>
          <ExternalLink size={13} /> Open wa.me
        </a>
        <Button variant="dangerSoft" size="small" onClick={handleUndo}>
          <RotateCcw size={13} /> Undo
        </Button>
      </div>
    </article>
  )
}
