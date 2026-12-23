import type { Vehicle } from '../clients/clientApi'
import type { StoreVehiclePayload } from '../clients/vehicleApi'

/** The values of the vehicle inputs. An input always holds text, so the year does too. */
export interface VehicleForm {
  plate_code: string
  plate_number: string
  make: string
  model: string
  year: string
  color: string
  notes: string
}

export function getVehicleForm(vehicle: Vehicle | null): VehicleForm {
  return {
    plate_code: vehicle?.plate_code ?? '',
    plate_number: vehicle?.plate_number ?? '',
    make: vehicle?.make ?? '',
    model: vehicle?.model ?? '',
    year: vehicle?.year ? String(vehicle.year) : '',
    color: vehicle?.color ?? '',
    notes: vehicle?.notes ?? '',
  }
}

export function getVehiclePayload(clientId: number, form: VehicleForm): StoreVehiclePayload {
  return {
    client_id: clientId,
    plate_code: form.plate_code.trim() || null,
    plate_number: form.plate_number.trim(),
    make: form.make.trim() || null,
    model: form.model.trim() || null,
    year: form.year ? Number(form.year) : null,
    color: form.color.trim() || null,
    notes: form.notes.trim() || null,
  }
}
