import type { Status } from '../../../types/statusTypes'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Select from '../../common/Select'
import Textarea from '../../common/Textarea'
import type { ClientForm } from '../../../helpers/clientForm'

interface ClientFieldsProps {
  form: ClientForm
  errors: Record<string, string>
  statuses: Status[]
  /** The chosen status, or the default one while none was chosen. */
  statusId: number | undefined
  onChange: (form: ClientForm) => void
}

export default function ClientFields({ form, errors, statuses, statusId, onChange }: ClientFieldsProps) {
  const set = (values: Partial<ClientForm>) => onChange({ ...form, ...values })

  return (
    <>
      <FormField label="Full Name *" error={errors.full_name}>
        <Input required maxLength={100} value={form.full_name} onChange={(event) => set({ full_name: event.target.value })} />
      </FormField>
      <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
        <FormField label="Phone *" error={errors.phone}>
          <Input required maxLength={20} placeholder="96171123456" value={form.phone} onChange={(event) => set({ phone: event.target.value })} />
        </FormField>
        <FormField label="Email" error={errors.email}>
          <Input type="email" maxLength={150} value={form.email} onChange={(event) => set({ email: event.target.value })} />
        </FormField>
      </div>
      <FormField label="Address" error={errors.address}>
        <Input maxLength={191} value={form.address} onChange={(event) => set({ address: event.target.value })} />
      </FormField>
      <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
        <FormField label="Status *" error={errors.status_id}>
          <Select required value={statusId ?? ''} onChange={(event) => set({ status_id: Number(event.target.value) })}>
            {statuses.map((status) => (
              <option key={status.status_id} value={status.status_id}>
                {status.name}
                {status.is_default ? ' (Default)' : ''}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Follow-up Date" error={errors.follow_up_date}>
          <Input type="date" value={form.follow_up_date} onChange={(event) => set({ follow_up_date: event.target.value })} />
          <span className="mt-1 block text-sm text-muted">The next day you want to contact this client. You get a notification on that day. Nothing is sent to the client.</span>
        </FormField>
      </div>
      <FormField label="Notes" error={errors.notes}>
        <Textarea maxLength={2000} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
      </FormField>
    </>
  )
}
