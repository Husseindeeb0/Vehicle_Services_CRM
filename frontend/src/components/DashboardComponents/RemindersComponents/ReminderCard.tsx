import { useState } from 'react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDeleteReminderMutation, useMarkReminderDoneMutation, type Reminder } from '../../../clients/reminderApi'
import { formatDateTime } from '../../../helpers/dates'
import { getErrorMessage } from '../../../store'
import { confirmAction, showError } from '../../../helpers/alerts'
import Badge from '../../common/Badge'
import Button from '../../common/Button'

interface ReminderCardProps {
  reminder: Reminder
  /** False on the client's own page. */
  showClient: boolean
  onEdit: () => void
}

export default function ReminderCard({ reminder, showClient, onEdit }: ReminderCardProps) {
  const [now] = useState(() => Date.now())
  const [markDone, { isLoading: isMarking }] = useMarkReminderDoneMutation()
  const [deleteReminder] = useDeleteReminderMutation()
  const isDone = Boolean(reminder.done_at)
  const isOverdue = !isDone && new Date(reminder.remind_at).getTime() < now

  const handleMarkDone = async () => {
    try {
      await markDone(reminder.reminder_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const handleDelete = async () => {
    const confirmed = await confirmAction({
      title: 'Delete Reminder',
      message: `Are you sure you want to delete reminder "${reminder.title}"?`,
      confirmLabel: 'Delete Reminder',
    })
    if (!confirmed) {
      return
    }

    try {
      await deleteReminder(reminder.reminder_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <article className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line px-4.5 py-4 ${isDone ? 'bg-slate-50 opacity-70' : 'bg-surface'} ${isOverdue ? 'border-l-4 border-l-danger' : ''}`}>
      <div className="flex min-w-55 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold">{reminder.title}</h3>
          <Badge tone={isDone ? 'green' : isOverdue ? 'red' : 'amber'}>{isDone ? 'Done' : isOverdue ? 'Overdue' : 'Pending'}</Badge>
        </div>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {showClient && (
            <span>
              Client:{' '}
              <Link to={`/reports/clients?client=${reminder.client_id}`} className="font-semibold text-blue-600 hover:underline">
                {reminder.client?.full_name ?? `Client #${reminder.client_id}`}
              </Link>
            </span>
          )}
          <span>Remind at: {formatDateTime(reminder.remind_at)}</span>
          {isDone && <span>• Done: {formatDateTime(reminder.done_at)}</span>}
        </p>
        {reminder.note && <p className="text-sm text-muted">{reminder.note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {!isDone && (
          <Button variant="successSoft" size="small" disabled={isMarking} onClick={handleMarkDone}>
            <Check size={13} /> Mark Done
          </Button>
        )}
        <Button variant="secondary" size="small" onClick={onEdit}>
          <Pencil size={13} /> Edit
        </Button>
        <Button variant="dangerSoft" size="small" onClick={handleDelete}>
          <Trash2 size={13} /> Delete
        </Button>
      </div>
    </article>
  )
}
