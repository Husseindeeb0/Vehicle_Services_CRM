import { useState, type FormEvent } from 'react'
import { Car } from 'lucide-react'
import { useCreateClientMutation, useUpdateClientMutation, type Client } from '../../../clients/clientApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { useCreateVehicleMutation } from '../../../clients/vehicleApi'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import Modal from '../../common/Modal'
import ClientFields from './ClientFields'
import { getClientForm, getClientPayload } from '../../../helpers/clientForm'
import VehicleFields from './VehicleFields'
import { getVehicleForm, getVehiclePayload } from '../../../helpers/vehicleForm'

interface ClientFormModalProps {
  open: boolean
  /** null = add, a client = edit it. */
  client: Client | null
  onClose: () => void
}

export default function ClientFormModal({ open, client, onClose }: ClientFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={client ? 'Edit Client' : 'Add New Client'}>
      <ClientFormBody client={client} onClose={onClose} />
    </Modal>
  )
}

function ClientFormBody({ client, onClose }: Omit<ClientFormModalProps, 'open'>) {
  const [form, setForm] = useState(() => getClientForm(client))
  const [vehicleForm, setVehicleForm] = useState(() => getVehicleForm(null))
  // The client is saved before its vehicle. If only the vehicle is refused, saving again must not add the client twice.
  const [savedClient, setSavedClient] = useState<Client | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const { data: statuses = [], error: statusesError } = useGetStatusesQuery('client')
  // Two requests, so two keys.
  const clientKey = useIdempotencyKey()
  const vehicleKey = useIdempotencyKey()
  const [createClient, { isLoading: isCreating }] = useCreateClientMutation()
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation()
  const [createVehicle, { isLoading: isCreatingVehicle }] = useCreateVehicleMutation()
  const statusId = form.status_id ?? (statuses.find((status) => status.is_default) ?? statuses[0])?.status_id

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    if (statusId === undefined) {
      return
    }

    const hasVehicle = Object.values(vehicleForm).some((value) => value.trim() !== '')
    if (hasVehicle && !vehicleForm.plate_number.trim()) {
      setFieldErrors({ plate_number: 'Plate number is required when adding a vehicle.' })
      setErrorMessage('Please enter a plate number for the vehicle, or clear the vehicle fields.')
      return
    }

    try {
      if (client) {
        await updateClient({ client_id: client.client_id, ...getClientPayload(form, statusId) }).unwrap()
      } else {
        const newClient = savedClient ?? (await createClient({ idempotency_key: clientKey, ...getClientPayload(form, statusId) }).unwrap()).data
        setSavedClient(newClient)
        if (hasVehicle) {
          await createVehicle({ idempotency_key: vehicleKey, ...getVehiclePayload(newClient.client_id, vehicleForm) }).unwrap()
        }
      }
      onClose()
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormError message={errorMessage ?? (statusesError ? getErrorMessage(statusesError) : null)} />
      <ClientFields form={form} errors={fieldErrors} statuses={statuses} statusId={statusId} onChange={setForm} />

      {!client && (
        <section className="border-t border-line pt-4">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold">
              <Car size={16} /> First Vehicle (Optional)
            </h3>
            <span className="text-xs text-muted">You can add more vehicles in Client Details</span>
          </div>
          {savedClient && (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-100 px-3.5 py-2.5 text-sm text-amber-800">
              Client “{savedClient.full_name}” was saved. Fix the vehicle details below or clear them and click Save to finish.
            </p>
          )}
          <VehicleFields form={vehicleForm} errors={fieldErrors} isPlateRequired={false} onChange={setVehicleForm} />
        </section>
      )}

      <FormActions isSaving={isCreating || isUpdating || isCreatingVehicle} onCancel={onClose} />
    </form>
  )
}
