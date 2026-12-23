import { Bell, Clock } from 'lucide-react'
import { useGetAdminNotificationsQuery } from '../../../clients/adminNotificationApi'
import { useGetRemindersQuery } from '../../../clients/reminderApi'
import Tabs from '../../common/Tabs'

export type RemindersTab = 'reminders' | 'notifications'

export default function RemindersTabs({ value, onChange }: { value: RemindersTab; onChange: (tab: RemindersTab) => void }) {
  // The same requests as the list's first page and the bell.
  const reminders = useGetRemindersQuery({ page: 1 }).data?.meta.total
  const unread = useGetAdminNotificationsQuery({ unread: true }).data?.meta.total

  return (
    <Tabs
      label="Reminders or notifications"
      items={[
        { value: 'reminders', label: 'Reminders', icon: Clock, count: reminders },
        { value: 'notifications', label: 'Notifications', icon: Bell, count: unread === undefined ? undefined : `${unread} unread` },
      ]}
      value={value}
      onChange={onChange}
    />
  )
}
