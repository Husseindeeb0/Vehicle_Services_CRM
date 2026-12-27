import { useState, type FormEvent } from 'react'
import { Car, Plus, Trash2 } from 'lucide-react'
import { useCreateClientMutation, useUpdateClientMutation, type Client, type ClientVehiclePayload } from '../../../clients/clientApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { useCreateVehicleMutation } from '../../../clients/vehicleApi'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import Modal from '../../common/Modal'
import ClientFields from './ClientFields'
import { getClientForm, getClientPayload } from '../../../helpers/clientForm'
import VehicleFields from './VehicleFields'
import { getVehicleForm, getVehiclePayload, type VehicleForm } from '../../../helpers/vehicleForm'

interface EditableVehicle extends VehicleForm {
  vehicle_id?: number
  key: string
}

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
  const [vehicles, setVehicles] = useState<EditableVehicle[]>(() =>
    (client?.vehicles ?? []).map((v) => ({ ...getVehicleForm(v), vehicle_id: v.vehicle_id, key: `existing-${v.vehicle_id}` })),
  )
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

  const addVehicle = () => {
    setVehicles((prev) => [...prev, { ...getVehicleForm(null), key: `new-${Date.now()}-${prev.length}` }])
  }

  const updateVehicle = (key: string, next: VehicleForm) => {
    setVehicles((prev) => prev.map((v) => (v.key === key ? { ...v, ...next } : v)))
  }

  const removeVehicle = (key: string) => {
    setVehicles((prev) => prev.filter((v) => v.key !== key))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    if (statusId === undefined) {
      return
    }

    if (client) {
      const missingPlate = vehicles.find((v) => !v.plate_number.trim())
      if (missingPlate) {
        setErrorMessage('Every vehicle must have a plate number. Please fill it in or remove the vehicle.')
        return
      }
    } else {
      const hasVehicle = Object.values(vehicleForm).some((value) => value.trim() !== '')
      if (hasVehicle && !vehicleForm.plate_number.trim()) {
        setFieldErrors({ plate_number: 'Plate number is required when adding a vehicle.' })
        setErrorMessage('Please enter a plate number for the vehicle, or clear the vehicle fields.')
        return
      }
    }

    try {
      if (client) {
        const vehiclePayloads: ClientVehiclePayload[] = vehicles.map((v) => ({
          ...(v.vehicle_id ? { vehicle_id: v.vehicle_id } : {}),
          plate_code: v.plate_code.trim() || null,
          plate_number: v.plate_number.trim(),
          make: v.make.trim() || null,
          model: v.model.trim() || null,
          year: v.year ? Number(v.year) : null,
          color: v.color.trim() || null,
          notes: v.notes.trim() || null,
        }))
        await updateClient({
          client_id: client.client_id,
          ...getClientPayload(form, statusId),
          vehicles: vehiclePayloads,
        }).unwrap()
      } else {
<<<<<<< HEAD
        const hasVehicle = Object.values(vehicleForm).some((value) => value.trim() !== '')
        const newClient = savedClient ?? (await createClient(getClientPayload(form, statusId)).unwrap()).data
=======
        const newClient = savedClient ?? (await createClient({ idempotency_key: clientKey, ...getClientPayload(form, statusId) }).unwrap()).data
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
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

      {client ? (
        <section className="border-t border-line pt-4">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold">
              <Car size={16} /> Vehicles ({vehicles.length})
            </h3>
            <Button type="button" variant="secondary" size="small" onClick={addVehicle}>
              <Plus size={14} /> Add Vehicle
            </Button>
          </div>
          {vehicles.length === 0 ? (
            <p className="mb-4 text-xs text-muted">No vehicles yet. Click &ldquo;Add Vehicle&rdquo; to add one.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {vehicles.map((vehicle, index) => (
                <div key={vehicle.key} className="rounded-lg border border-line bg-slate-50 p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted">
                      {vehicle.vehicle_id ? `Vehicle #${index + 1}` : `New Vehicle #${index + 1}`}
                    </span>
                    <Button type="button" variant="dangerSoft" size="small" onClick={() => removeVehicle(vehicle.key)}>
                      <Trash2 size={13} /> Remove
                    </Button>
                  </div>
                  <VehicleFields
                    form={vehicle}
                    errors={fieldErrors}
                    isPlateRequired={true}
                    onChange={(next) => updateVehicle(vehicle.key, next)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="border-t border-line pt-4">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold">
              <Car size={16} /> First Vehicle (Optional)
            </h3>
            <span className="text-xs text-muted">You can add more vehicles later by editing the client</span>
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
