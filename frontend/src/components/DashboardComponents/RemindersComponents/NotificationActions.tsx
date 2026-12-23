import { CheckCheck, RefreshCw } from 'lucide-react'
import { useGetAdminNotificationsQuery, useMarkAllNotificationsAsReadMutation } from '../../../clients/adminNotificationApi'
import { getErrorMessage } from '../../../store'
import { showError } from '../../../helpers/alerts'
import Button from '../../common/Button'

interface NotificationActionsProps {
  isChecking: boolean
  onCheck: () => void
}

/** The buttons above the notifications. */
export default function NotificationActions({ isChecking, onCheck }: NotificationActionsProps) {
  const unread = useGetAdminNotificationsQuery({ unread: true }).data?.meta.total ?? 0
  const [markAllAsRead, { isLoading: isMarking }] = useMarkAllNotificationsAsReadMutation()

  const handleMarkAll = async () => {
    try {
      await markAllAsRead().unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" disabled={isChecking} onClick={onCheck}>
        <RefreshCw size={15} className={isChecking ? 'animate-spin' : ''} /> {isChecking ? 'Checking...' : 'Check Due'}
      </Button>
      {unread > 0 && (
        <Button variant="secondary" disabled={isMarking} onClick={handleMarkAll}>
          <CheckCheck size={15} /> {isMarking ? 'Marking...' : 'Mark All as Read'}
        </Button>
      )}
    </div>
  )
}
