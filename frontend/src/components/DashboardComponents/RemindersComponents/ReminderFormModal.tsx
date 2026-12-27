import { useState, type FormEvent } from 'react'
import type { Client } from '../../../clients/clientApi'
import { useCreateReminderMutation, useUpdateReminderMutation, type Reminder } from '../../../clients/reminderApi'
import { toDateTimeLocal } from '../../../helpers/dates'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import ClientSelect from '../ClientsComponents/ClientSelect'

interface ReminderFormModalProps {
  open: boolean
  /** null = add, a reminder = edit it. */
  reminder: Reminder | null
  /** Set on a client's own page. Left out: the admin chooses the client of a new reminder. */
  client?: Client
  onClose: () => void
}

export default function ReminderFormModal({ open, ...props }: ReminderFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.reminder ? 'Edit Reminder' : 'New Reminder'}>
      <ReminderFormBody {...props} />
    </Modal>
  )
}

function ReminderFormBody({ reminder, client: fixedClient, onClose }: Omit<ReminderFormModalProps, 'open'>) {
  const [client, setClient] = useState<Client | null>(fixedClient ?? null)
  const [form, setForm] = useState({ title: reminder?.title ?? '', remind_at: toDateTimeLocal(reminder?.remind_at), note: reminder?.note ?? '' })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const idempotencyKey = useIdempotencyKey()
  const [createReminder, { isLoading: isCreating }] = useCreateReminderMutation()
  const [updateReminder, { isLoading: isUpdating }] = useUpdateReminderMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    const values = { title: form.title.trim(), remind_at: form.remind_at, note: form.note.trim() || null }

    try {
      if (reminder) {
        await updateReminder({ reminder_id: reminder.reminder_id, ...values }).unwrap()
      } else if (client) {
        await createReminder({ idempotency_key: idempotencyKey, client_id: client.client_id, ...values }).unwrap()
      } else {
        setErrorMessage('Please select a client.')
        return
      }
      onClose()
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormError message={errorMessage} />
      {!reminder && !fixedClient && (
        <FormField label="Client *" error={fieldErrors.client_id} isGroup>
          <ClientSelect value={client} onChange={setClient} />
        </FormField>
      )}
      <FormField label="Title *" error={fieldErrors.title}>
        <Input required maxLength={150} placeholder="Call client for service follow-up" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      </FormField>
      <FormField label="Remind At *" error={fieldErrors.remind_at}>
        <Input type="datetime-local" required value={form.remind_at} onChange={(event) => setForm({ ...form, remind_at: event.target.value })} />
        <span className="mt-1 block text-sm text-muted">The day and time you get a notification about it. Nothing is sent to the client.</span>
      </FormField>
      <FormField label="Note" error={fieldErrors.note}>
        <Textarea maxLength={2000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
      </FormField>
      <FormActions isSaving={isCreating || isUpdating} saveLabel="Save Reminder" onCancel={onClose} />
    </form>
  )
}
