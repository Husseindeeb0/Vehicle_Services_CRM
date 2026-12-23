import { useGetAdminNotificationsQuery } from '../../../clients/adminNotificationApi'
import { useGetRemindersQuery } from '../../../clients/reminderApi'
import StatCard from '../../common/StatCard'

/** The totals come from the backend: a page of the list knows only its own 10 reminders. */
export default function ReminderStats() {
  const pending = useGetRemindersQuery({ page: 1, state: 'pending' }).data?.meta.total
  const overdue = useGetRemindersQuery({ page: 1, state: 'overdue' }).data?.meta.total
  const done = useGetRemindersQuery({ page: 1, state: 'done' }).data?.meta.total
  // The same request as the bell in the header.
  const unread = useGetAdminNotificationsQuery({ unread: true }).data?.meta.total

  return (
    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Pending Reminders" value={pending} />
      <StatCard label="Overdue" value={overdue} valueClassName="text-danger" />
      <StatCard label="Unread Notifications" value={unread} valueClassName="text-primary" />
      <StatCard label="Completed" value={done} />
    </div>
  )
}
