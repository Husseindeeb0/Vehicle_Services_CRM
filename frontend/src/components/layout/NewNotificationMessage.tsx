import { BellRing, X } from 'lucide-react'
import type { AdminNotification } from '../../clients/adminNotificationApi'
import { NOTIFICATION_TYPES } from '../../constants/notificationTypes'
import IconButton from '../common/IconButton'

/** More of them do not fit in a small message. The list has the rest. */
const MAX_SHOWN = 2

interface NewNotificationMessageProps {
  notifications: AdminNotification[]
  /** Opens the list of the bell. */
  onOpen: () => void
  onClose: () => void
}

/** Appears under the bell when something new arrives, on every page. */
export default function NewNotificationMessage({ notifications, onOpen, onClose }: NewNotificationMessageProps) {
  return (
    <div
      role="status"
      className="absolute inset-x-3 top-full z-20 mt-2 flex items-start gap-1 rounded-xl border border-line border-l-4 border-l-primary bg-surface p-2 shadow-xl sm:inset-x-auto sm:right-0 sm:w-96"
    >
      <button type="button" onClick={onOpen} className="flex flex-1 cursor-pointer gap-3 rounded-lg p-2 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-primary">
        <BellRing size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <span className="flex flex-col gap-1.5 text-sm">
          {notifications.slice(0, MAX_SHOWN).map((item) => (
            <span key={item.admin_notification_id}>
              <span className="block font-semibold">{NOTIFICATION_TYPES[item.type].label}</span>
              {item.message}
            </span>
          ))}
          {notifications.length > MAX_SHOWN && <span className="font-semibold text-blue-600">See the others</span>}
        </span>
      </button>
      <IconButton label="Close" onClick={onClose}>
        <X size={16} />
      </IconButton>
    </div>
  )
}
