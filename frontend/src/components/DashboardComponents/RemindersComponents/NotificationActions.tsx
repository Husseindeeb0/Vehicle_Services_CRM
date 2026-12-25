import { RefreshCw } from 'lucide-react'
import { useGetAdminNotificationsQuery } from '../../../clients/adminNotificationApi'
import Button from '../../common/Button'
import MarkAllReadButton from './MarkAllReadButton'

interface NotificationActionsProps {
  isChecking: boolean
  onCheck: () => void
}

/** The buttons above the notifications. */
export default function NotificationActions({ isChecking, onCheck }: NotificationActionsProps) {
  const unread = useGetAdminNotificationsQuery({ unread: true }).data?.meta.total ?? 0

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" disabled={isChecking} onClick={onCheck}>
        <RefreshCw size={15} className={isChecking ? 'animate-spin' : ''} /> {isChecking ? 'Checking...' : 'Check Due'}
      </Button>
      {unread > 0 && <MarkAllReadButton />}
    </div>
  )
}
