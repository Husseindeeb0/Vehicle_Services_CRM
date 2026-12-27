import { useState, type FormEvent } from 'react'
import {
  useCreateClientMutation,
  useUpdateClientMutation,
  type Client,
} from '../../../clients/clientApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { getClientForm, getClientPayload } from '../../../helpers/clientForm'
import {
  getVehicleErrors,
  getVehicleForm,
  getVehiclePayloads,
  type VehicleForm,
  type VehicleFormErrors,
} from '../../../helpers/vehicleForm'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import Modal from '../../common/Modal'
import ClientFields from './ClientFields'
import ClientVehiclesField from './ClientVehiclesField'

interface ClientFormModalProps {
  open: boolean
  /** null = add, a client = edit it. */
  client: Client | null
  onClose: () => void
}

/** A client and all their vehicles, saved with one request: the backend saves everything or nothing. */
export default function ClientFormModal({ open, client, onClose }: ClientFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={client ? 'Edit Client' : 'Add New Client'}>
      <ClientFormBody client={client} onClose={onClose} />
    </Modal>
  )
}

function getInitialVehicles(client: Client | null): VehicleForm[] {
  return (client?.vehicles ?? []).map((vehicle, index) => getVehicleForm(vehicle, index + 1))
}

function ClientFormBody({ client, onClose }: Omit<ClientFormModalProps, 'open'>) {
  const [form, setForm] = useState(() => getClientForm(client))
  const [vehicles, setVehicles] = useState(() => getInitialVehicles(client))
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [vehicleErrors, setVehicleErrors] = useState<VehicleFormErrors>({})

  const { data: statuses = [], error: statusesError } = useGetStatusesQuery('client')
  const idempotencyKey = useIdempotencyKey()
  const [createClient, { isLoading: isCreating }] = useCreateClientMutation()
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation()
  const statusId =
    form.status_id ?? (statuses.find((status) => status.is_default) ?? statuses[0])?.status_id

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    setVehicleErrors({})
    if (statusId === undefined) {
      return
    }

    const payload = getClientPayload(form, statusId)
    const vehiclePayloads = getVehiclePayloads(vehicles)

    try {
      if (client) {
        // undefined is left out of the request, and the backend then leaves the vehicles as they are.
        const vehiclesChanged =
          JSON.stringify(vehiclePayloads) !==
          JSON.stringify(getVehiclePayloads(getInitialVehicles(client)))
        await updateClient({
          client_id: client.client_id,
          ...payload,
          vehicles: vehiclesChanged ? vehiclePayloads : undefined,
        }).unwrap()
      } else {
        await createClient({
          idempotency_key: idempotencyKey,
          ...payload,
          vehicles: vehiclePayloads,
        }).unwrap()
      }
      onClose()
    } catch (error) {
      const errors = getValidationErrors(error)
      setFieldErrors(errors)
      setVehicleErrors(getVehicleErrors(errors, vehicles))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <ClientFields
        form={form}
        errors={fieldErrors}
        statuses={statuses}
        statusId={statusId}
        onChange={setForm}
      />
      <ClientVehiclesField rows={vehicles} errors={vehicleErrors} onChange={setVehicles} />
      {/* Beside the Save button and not at the top: with several vehicles, the top of the form is out of sight. */}
      <FormError
        message={errorMessage ?? (statusesError ? getErrorMessage(statusesError) : null)}
      />
      <FormActions isSaving={isCreating || isUpdating} onCancel={onClose} />
    </form>
  )
}
