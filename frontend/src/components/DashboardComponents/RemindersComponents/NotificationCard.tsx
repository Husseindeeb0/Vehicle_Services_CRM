import { Check, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMarkNotificationAsReadMutation, type AdminNotification } from '../../../clients/adminNotificationApi'
import { NOTIFICATION_TYPES } from '../../../constants/notificationTypes'
import { formatDateTime, formatDay } from '../../../helpers/dates'
import { getErrorMessage } from '../../../store'
import { showError } from '../../../helpers/alerts'
import Badge from '../../common/Badge'
import Button from '../../common/Button'

interface NotificationCardProps {
  notification: AdminNotification
  onWhatsApp: () => void
}

export default function NotificationCard({ notification, onWhatsApp }: NotificationCardProps) {
  const [markAsRead, { isLoading }] = useMarkNotificationAsReadMutation()
  const type = NOTIFICATION_TYPES[notification.type]
  const isUnread = !notification.read_at

  const handleMarkRead = async () => {
    try {
      await markAsRead(notification.admin_notification_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    // Every click inside marks it as read, also on the buttons and the client's name, so they do not send it again.
    <article
      onClick={() => {
        if (isUnread && !isLoading) {
          void handleMarkRead()
        }
      }}
      className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line px-4.5 py-4 transition-colors ${isUnread ? 'cursor-pointer border-l-4 border-l-primary bg-blue-50/40' : 'bg-slate-50 opacity-70'}`}
    >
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
<<<<<<< HEAD
            <Link to={`/reports/clients?client_id=${notification.client_id}`} className="font-semibold text-blue-600 hover:underline">
=======
            <Link to={`/reports/clients?client=${notification.client_id}`} className="font-semibold text-blue-600 hover:underline">
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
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
          <Button variant="successSoft" size="small" disabled={isLoading}>
            <Check size={13} /> Mark as Read
          </Button>
        )}
      </div>
    </article>
  )
}
