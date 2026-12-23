import { useState, type FormEvent } from 'react'
import { useCreateStatusMutation, useUpdateStatusMutation } from '../../../clients/statusApi'
import { getErrorMessage } from '../../../store'
import type { Status, StatusType } from '../../../types/statusTypes'
import { hasErrors, type FormErrors } from '../../../validators/sharedValidator'
import { validateStatus, type StatusForm } from '../../../validators/statusValidator'
import { showError, showSuccess } from '../../../helpers/alerts'
import Button from '../../common/Button'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import Select from '../../common/Select'
import StatusColorField from './StatusColorField'
import { isStatusType, STATUS_TYPES, statusTypeLabels } from '../../../helpers/statusTypeLabels'

interface StatusFormModalProps {
  open: boolean
  /** null = add, a status = edit it. */
  status: Status | null
  /** The type a new status starts with: the one the page shows. */
  type: StatusType
  onClose: () => void
  /** After adding, with the new status's type, so the page can show it. */
  onAdded: (type: StatusType) => void
}

export default function StatusFormModal({ open, ...props }: StatusFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.status ? 'Edit status' : 'Add status'}>
      <StatusFormBody {...props} />
    </Modal>
  )
}

function StatusFormBody({ status, type, onClose, onAdded }: Omit<StatusFormModalProps, 'open'>) {
  const [form, setForm] = useState<StatusForm>({ type: status?.type ?? type, name: status?.name ?? '', color: status?.color ?? '', is_default: false })
  const [errors, setErrors] = useState<FormErrors<StatusForm>>({})
  const [createStatus, { isLoading: isCreating }] = useCreateStatusMutation()
  const [updateStatus, { isLoading: isUpdating }] = useUpdateStatusMutation()
  const isSaving = isCreating || isUpdating

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateStatus(form)
    setErrors(found)
    if (hasErrors(found)) {
      return
    }

    const name = form.name.trim()
    const color = form.color || null

    try {
      if (status) {
        // Only what changed. undefined is left out of the JSON; null clears the color.
        await updateStatus({
          status_id: status.status_id,
          name: name !== status.name ? name : undefined,
          color: color !== status.color ? color : undefined,
        }).unwrap()
        showSuccess('Status updated')
      } else {
        await createStatus({ type: form.type, name, color, is_default: form.is_default }).unwrap()
        showSuccess('Status added')
        onAdded(form.type)
      }
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* The type never changes, so it is only asked for a new status. */}
      {!status && (
        <FormField label="For">
          <Select value={form.type} onChange={(event) => isStatusType(event.target.value) && setForm({ ...form, type: event.target.value })}>
            {STATUS_TYPES.map((option) => (
              <option key={option} value={option}>
                {statusTypeLabels[option]}
              </option>
            ))}
          </Select>
        </FormField>
      )}
      <FormField label="Name" error={errors.name}>
        <Input value={form.name} aria-invalid={Boolean(errors.name)} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </FormField>
      <StatusColorField value={form.color} onChange={(color) => setForm({ ...form, color })} />
      {errors.color && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {errors.color}
        </p>
      )}
      {!status && (
        <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_default} onChange={(event) => setForm({ ...form, is_default: event.target.checked })} className="size-4 accent-primary" />
          Make it the default for every new {form.type}
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </form>
  )
}
