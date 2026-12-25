import { Link } from 'react-router-dom'
import type { AdminNotification } from '../../clients/adminNotificationApi'
import { getErrorMessage } from '../../store'
import type { PaginatedResponse } from '../../types/sharedTypes'
import Loader from '../common/Loader'
import MarkAllReadButton from '../DashboardComponents/RemindersComponents/MarkAllReadButton'
import NotificationCard from '../DashboardComponents/RemindersComponents/NotificationCard'

interface NotificationsPanelProps {
  /** The newest unread ones: the first page. */
  data: PaginatedResponse<AdminNotification> | undefined
  error: unknown
  onClose: () => void
  onWhatsApp: (notification: AdminNotification) => void
}

/** Opens under the bell. A notification leaves it once it is read. The page has all of them, also the read ones. */
export default function NotificationsPanel({ data, error, onClose, onWhatsApp }: NotificationsPanelProps) {
  return (
    <section
      aria-label="Latest notifications"
      // On a phone it takes the whole width under the header.
      className="absolute inset-x-3 top-full z-20 mt-2 flex max-h-[min(32rem,calc(100dvh-6rem))] flex-col rounded-xl border border-line bg-surface shadow-xl sm:inset-x-auto sm:right-0 sm:w-96"
      onClick={(event) => {
        // A link, such as the client's name, opens another page: the list would stay over it.
        if ((event.target as Element).closest('a')) {
          onClose()
        }
      }}
    >
      <div className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h2 className="font-semibold">Notifications</h2>
        {data && data.meta.total > 0 && <MarkAllReadButton size="small" />}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
        {error ? (
          <p role="alert" className="p-3 text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        ) : !data ? (
          <Loader layout="small" />
        ) : data.data.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted">You are all caught up! No unread notifications.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data.data.map((item) => (
              <NotificationCard key={item.admin_notification_id} notification={item} onWhatsApp={() => onWhatsApp(item)} />
            ))}
          </div>
        )}
      </div>
      <Link to="/reminders?tab=notifications" className="border-t border-line py-3 text-center text-sm font-semibold text-blue-600 hover:underline">
        See all notifications
      </Link>
    </section>
  )
}
