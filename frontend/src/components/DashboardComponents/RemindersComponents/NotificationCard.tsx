import { Check, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMarkNotificationAsReadMutation, type AdminNotification, type NotificationType } from '../../../clients/adminNotificationApi'
import { formatDateTime, formatDay } from '../../../helpers/dates'
import { getErrorMessage } from '../../../store'
import { showError } from '../../../helpers/alerts'
import Badge, { type BadgeTone } from '../../common/Badge'
import Button from '../../common/Button'

const TYPES: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  follow_up: { label: 'Follow-Up', tone: 'blue' },
  reminder: { label: 'Reminder', tone: 'amber' },
  deal_expiry: { label: 'Deal Expiry', tone: 'red' },
}

interface NotificationCardProps {
  notification: AdminNotification
  onWhatsApp: () => void
}

export default function NotificationCard({ notification, onWhatsApp }: NotificationCardProps) {
  const [markAsRead, { isLoading }] = useMarkNotificationAsReadMutation()
  const type = TYPES[notification.type]
  const isUnread = !notification.read_at

  const handleMarkRead = async () => {
    try {
      await markAsRead(notification.admin_notification_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <article className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line px-4.5 py-4 ${isUnread ? 'border-l-4 border-l-primary bg-blue-50/40' : 'bg-slate-50 opacity-70'}`}>
      <div className="flex min-w-55 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone={type.tone}>{type.label}</Badge>
          <Badge tone={isUnread ? 'blue' : 'gray'}>{isUnread ? 'Unread' : 'Read'}</Badge>
          <span>Due: {formatDay(notification.due_on)}</span>
        </div>
        <p className="text-sm font-semibold">{notification.message}</p>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>
            Client:{' '}
            <Link to={`/clients/${notification.client_id}`} className="font-semibold text-blue-600 hover:underline">
              {notification.client?.full_name ?? `Client #${notification.client_id}`}
            </Link>
          </span>
          {!isUnread && <span>• Read at: {formatDateTime(notification.read_at)}</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {notification.client && (
          <Button variant="successSoft" size="small" onClick={onWhatsApp}>
            <MessageCircle size={13} /> Send WhatsApp
          </Button>
        )}
        {isUnread && (
          <Button variant="successSoft" size="small" disabled={isLoading} onClick={handleMarkRead}>
            <Check size={13} /> Mark as Read
          </Button>
        )}
      </div>
    </article>
  )
}
