import { CheckCheck } from 'lucide-react'
import { useMarkAllNotificationsAsReadMutation } from '../../../clients/adminNotificationApi'
import { showError } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import Button from '../../common/Button'

export default function MarkAllReadButton({ size }: { size?: 'small' }) {
  const [markAllAsRead, { isLoading }] = useMarkAllNotificationsAsReadMutation()

  const handleClick = async () => {
    try {
      await markAllAsRead().unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <Button variant="secondary" size={size} disabled={isLoading} onClick={handleClick}>
      <CheckCheck size={15} /> {isLoading ? 'Marking...' : 'Mark All as Read'}
    </Button>
  )
}
