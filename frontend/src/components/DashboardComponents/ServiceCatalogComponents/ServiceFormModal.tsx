import { useState, type FormEvent } from 'react'
import { useCreateServiceMutation, useUpdateServiceMutation } from '../../../clients/serviceApi'
import { getErrorMessage } from '../../../store'
import type { Service, SubServiceRequest } from '../../../types/serviceTypes'
import { validateService, validateSubServices, type ServiceForm } from '../../../validators/serviceValidator'
import { hasErrors, type FormErrors } from '../../../validators/sharedValidator'
import { showError, showSuccess } from '../../../helpers/alerts'
import Button from '../../common/Button'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import SubServicesField from './SubServicesField'

interface ServiceFormModalProps {
  open: boolean
  /** null = add, a service = edit it. */
  service: Service | null
  onClose: () => void
}

export default function ServiceFormModal({ open, ...props }: ServiceFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.service ? 'Edit service' : 'Add service'}>
      <ServiceFormBody {...props} />
    </Modal>
  )
}

function getInitialForm(service: Service | null): ServiceForm {
  return {
    name: service?.name ?? '',
    description: service?.description ?? '',
    is_active: service?.is_active ?? true,
    sub_services: (service?.sub_services ?? []).map((subService, index) => ({ ...subService, key: index + 1, is_removed: false })),
  }
}

/** The list the API receives: without the removed ones, which is how they are removed. */
function getSubServices(form: ServiceForm): SubServiceRequest[] {
  return form.sub_services.filter((row) => !row.is_removed).map((row) => ({ sub_service_id: row.sub_service_id, name: row.name.trim(), is_active: row.is_active }))
}

function ServiceFormBody({ service, onClose }: Omit<ServiceFormModalProps, 'open'>) {
  const [form, setForm] = useState<ServiceForm>(() => getInitialForm(service))
  const [errors, setErrors] = useState<FormErrors<ServiceForm>>({})
  const [subServiceErrors, setSubServiceErrors] = useState<Partial<Record<number, string>>>({})
  const [createService, { isLoading: isCreating }] = useCreateServiceMutation()
  const [updateService, { isLoading: isUpdating }] = useUpdateServiceMutation()
  const isSaving = isCreating || isUpdating

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateService(form)
    const foundInRows = validateSubServices(form.sub_services)
    setErrors(found)
    setSubServiceErrors(foundInRows)
    if (hasErrors(found) || hasErrors(foundInRows)) {
      return
    }

    const name = form.name.trim()
    const description = form.description.trim() || null
    const subServices = getSubServices(form)

    try {
      if (service) {
        // Only what changed. undefined is left out of the JSON; null clears the description.
        const subServicesChanged = JSON.stringify(subServices) !== JSON.stringify(getSubServices(getInitialForm(service)))
        await updateService({
          service_id: service.service_id,
          name: name !== service.name ? name : undefined,
          description: description !== service.description ? description : undefined,
          is_active: form.is_active !== service.is_active ? form.is_active : undefined,
          sub_services: subServicesChanged ? subServices : undefined,
        }).unwrap()
      } else {
        await createService({ name, description, is_active: form.is_active, sub_services: subServices }).unwrap()
      }
      showSuccess(service ? 'Service updated' : 'Service added')
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField label="Name" error={errors.name}>
        <Input value={form.name} aria-invalid={Boolean(errors.name)} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </FormField>
      <FormField label="Description (optional)" error={errors.description}>
        <Textarea value={form.description} aria-invalid={Boolean(errors.description)} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </FormField>
      <SubServicesField rows={form.sub_services} errors={subServiceErrors} onChange={(rows) => setForm({ ...form, sub_services: rows })} />
      {errors.sub_services && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {errors.sub_services}
        </p>
      )}
      <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="size-4 shrink-0 accent-primary" />
        Active: new leads can choose this service. Turn it off when you stop offering it; old leads and deals keep it.
      </label>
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
