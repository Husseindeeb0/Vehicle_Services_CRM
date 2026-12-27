import { useState, type FormEvent } from 'react'
import type { Vehicle } from '../../../clients/clientApi'
import { useCreateVehicleMutation, useUpdateVehicleMutation } from '../../../clients/vehicleApi'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import VehicleFields from '../ClientsComponents/VehicleFields'
import { getVehicleForm, getVehiclePayload } from '../../../helpers/vehicleForm'

interface VehicleFormModalProps {
  open: boolean
  clientId: number
  /** null = add, a vehicle = edit it. */
  vehicle: Vehicle | null
  onClose: () => void
}

export default function VehicleFormModal({ open, ...props }: VehicleFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.vehicle ? 'Edit Vehicle' : 'Add Vehicle'}>
      <VehicleFormBody {...props} />
    </Modal>
  )
}

function VehicleFormBody({ clientId, vehicle, onClose }: Omit<VehicleFormModalProps, 'open'>) {
  const [form, setForm] = useState(() => getVehicleForm(vehicle))
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const idempotencyKey = useIdempotencyKey()
  const [createVehicle, { isLoading: isCreating }] = useCreateVehicleMutation()
  const [updateVehicle, { isLoading: isUpdating }] = useUpdateVehicleMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    const payload = getVehiclePayload(clientId, form)

    try {
      if (vehicle) {
        await updateVehicle({ vehicle_id: vehicle.vehicle_id, ...payload }).unwrap()
      } else {
        await createVehicle({ idempotency_key: idempotencyKey, ...payload }).unwrap()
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
      <VehicleFields form={form} errors={fieldErrors} isPlateRequired onChange={setForm} />
      <FormField label="Notes" error={fieldErrors.notes}>
        <Textarea rows={2} maxLength={2000} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
      </FormField>
      <FormActions isSaving={isCreating || isUpdating} saveLabel="Save Vehicle" onCancel={onClose} />
    </form>
  )
}
