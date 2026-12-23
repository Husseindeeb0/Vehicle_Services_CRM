import { useState } from 'react'
import { useGetRemindersQuery, type Reminder } from '../../../clients/reminderApi'
import PagedList from '../../common/PagedList'
import ReminderCard from '../RemindersComponents/ReminderCard'
import ReminderFormModal from '../RemindersComponents/ReminderFormModal'

export default function ClientReminders({ clientId }: { clientId: number }) {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Reminder | null>(null)
  const { data, error, isFetching } = useGetRemindersQuery({ client_id: clientId, page })

  return (
    <section aria-label="Reminders">
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No reminders for this client yet." layout="cards">
        {(reminders) => reminders.map((reminder) => <ReminderCard key={reminder.reminder_id} reminder={reminder} showClient={false} onEdit={() => setEditing(reminder)} />)}
      </PagedList>
      <ReminderFormModal open={editing !== null} reminder={editing} onClose={() => setEditing(null)} />
    </section>
  )
}
