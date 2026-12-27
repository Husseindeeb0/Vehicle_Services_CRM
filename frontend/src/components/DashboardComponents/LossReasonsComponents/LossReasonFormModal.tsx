import { useState, type FormEvent } from 'react'
import { useCreateLossReasonMutation, useUpdateLossReasonMutation } from '../../../clients/lossReasonApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage } from '../../../store'
import type { LossReason } from '../../../types/lossReasonTypes'
import { validateLossReason, type LossReasonForm } from '../../../validators/lossReasonValidator'
import { hasErrors, type FormErrors } from '../../../validators/sharedValidator'
import FormActions from '../../common/FormActions'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'

interface LossReasonFormModalProps {
  open: boolean
  /** null = add, a reason = edit it. */
  lossReason: LossReason | null
  onClose: () => void
}

export default function LossReasonFormModal({ open, ...props }: LossReasonFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.lossReason ? 'Edit loss reason' : 'Add loss reason'}>
      <LossReasonFormBody {...props} />
    </Modal>
  )
}

function getInitialForm(lossReason: LossReason | null): LossReasonForm {
  return {
    name: lossReason?.name ?? '',
    service: lossReason && lossReason.service_id !== null ? { service_id: lossReason.service_id, name: lossReason.service_name ?? '' } : null,
    is_active: lossReason?.is_active ?? true,
  }
}

function LossReasonFormBody({ lossReason, onClose }: Omit<LossReasonFormModalProps, 'open'>) {
  const [form, setForm] = useState<LossReasonForm>(() => getInitialForm(lossReason))
  const [errors, setErrors] = useState<FormErrors<LossReasonForm>>({})
  const idempotencyKey = useIdempotencyKey()
  const [createLossReason, { isLoading: isCreating }] = useCreateLossReasonMutation()
  const [updateLossReason, { isLoading: isUpdating }] = useUpdateLossReasonMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateLossReason(form)
    setErrors(found)
    if (hasErrors(found)) {
      return
    }

    const name = form.name.trim()
    const serviceId = form.service?.service_id ?? null

    try {
      if (lossReason) {
        // Only what changed. undefined is left out of the JSON; null means all services.
        await updateLossReason({
          loss_reason_id: lossReason.loss_reason_id,
          name: name !== lossReason.name ? name : undefined,
          service_id: serviceId !== lossReason.service_id ? serviceId : undefined,
          is_active: form.is_active !== lossReason.is_active ? form.is_active : undefined,
        }).unwrap()
      } else {
        await createLossReason({ idempotency_key: idempotencyKey, name, service_id: serviceId, is_active: form.is_active }).unwrap()
      }
      showSuccess(lossReason ? 'Loss reason updated' : 'Loss reason added')
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField label="Reason" error={errors.name}>
        <Input value={form.name} aria-invalid={Boolean(errors.name)} placeholder="Such as: Too expensive" onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </FormField>
      <FormField label="Used for" isGroup>
        <ServiceSelect value={form.service} noneText="All services" onlyActive onChange={(service) => setForm({ ...form, service })} />
        <span className="mt-1 block text-sm text-muted">Choose a service only when the reason makes no sense for the others.</span>
      </FormField>
      <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="size-4 accent-primary" />
        Active: newly lost leads can choose this reason
      </label>
      <FormActions isSaving={isCreating || isUpdating} onCancel={onClose} />
    </form>
  )
}
