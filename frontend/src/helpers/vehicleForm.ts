import type { ClientVehiclePayload, Vehicle } from '../clients/clientApi'

/** One vehicle of the client's form. An input always holds text, so the year does too. */
export interface VehicleForm {
  /** Tells the rows apart, because a new one has no ID yet. */
  key: number
  /** null = a new one. */
  vehicle_id: number | null
  plate_code: string
  plate_number: string
  make: string
  model: string
  year: string
  color: string
  notes: string
  /** A saved one that will be removed. It stays visible until saving, so this can be undone. */
  is_removed: boolean
}

/** Row key => input name => error message. */
export type VehicleFormErrors = Partial<Record<number, Record<string, string>>>

/** null = an empty form for a new vehicle. */
export function getVehicleForm(vehicle: Vehicle | null, key: number): VehicleForm {
  return {
    key,
    vehicle_id: vehicle?.vehicle_id ?? null,
    plate_code: vehicle?.plate_code ?? '',
    plate_number: vehicle?.plate_number ?? '',
    make: vehicle?.make ?? '',
    model: vehicle?.model ?? '',
    year: vehicle?.year ? String(vehicle.year) : '',
    color: vehicle?.color ?? '',
    notes: vehicle?.notes ?? '',
    is_removed: false,
  }
}

/** The list the API receives: without the removed ones, which is how they are removed. */
export function getVehiclePayloads(rows: VehicleForm[]): ClientVehiclePayload[] {
  return rows
    .filter((row) => !row.is_removed)
    .map((row) => ({
      vehicle_id: row.vehicle_id,
      plate_code: row.plate_code.trim() || null,
      plate_number: row.plate_number.trim(),
      make: row.make.trim() || null,
      model: row.model.trim() || null,
      year: row.year ? Number(row.year) : null,
      color: row.color.trim() || null,
      notes: row.notes.trim() || null,
    }))
}

/** The backend names an error by its place in the sent list, such as "vehicles.0.year". This finds the row it is about. */
export function getVehicleErrors(
  errors: Record<string, string>,
  rows: VehicleForm[],
): VehicleFormErrors {
  const sentRows = rows.filter((row) => !row.is_removed)
  const byRow: VehicleFormErrors = {}
  for (const [name, message] of Object.entries(errors)) {
    const [list, index, field] = name.split('.')
    const row = list === 'vehicles' ? sentRows[Number(index)] : undefined
    if (row && field) {
      byRow[row.key] = { ...byRow[row.key], [field]: message }
    }
  }

  return byRow
}
