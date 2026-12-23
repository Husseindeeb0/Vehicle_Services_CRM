import { useState } from 'react'
import { useGetRemindersQuery, type Reminder, type ReminderState } from '../../../clients/reminderApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import Select from '../../common/Select'
import ReminderCard from './ReminderCard'
import ReminderFormModal from './ReminderFormModal'

export default function RemindersList() {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [state, setState] = useState<ReminderState | ''>('')
  const [editing, setEditing] = useState<Reminder | null>(null)
  const { data, error, isFetching } = useGetRemindersQuery({ page, search: search || undefined, state: state || undefined })

  return (
    <section aria-label="Reminders">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Search reminders"
          placeholder="Search reminders by title, note, or client..."
          className="sm:max-w-96"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <Select
          aria-label="Show"
          className="sm:max-w-44"
          value={state}
          onChange={(event) => {
            setState(event.target.value as ReminderState | '')
            setPage(1)
          }}
        >
          <option value="">All Reminders</option>
          <option value="pending">Pending Only</option>
          <option value="done">Completed Only</option>
        </Select>
      </div>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No reminders match your filter." layout="cards">
        {(reminders) => reminders.map((reminder) => <ReminderCard key={reminder.reminder_id} reminder={reminder} showClient onEdit={() => setEditing(reminder)} />)}
      </PagedList>
      <ReminderFormModal open={editing !== null} reminder={editing} onClose={() => setEditing(null)} />
    </section>
  )
}
