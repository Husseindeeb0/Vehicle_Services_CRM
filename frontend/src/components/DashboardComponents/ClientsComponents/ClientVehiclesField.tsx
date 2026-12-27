import { Car, Plus, Trash2, Undo2 } from 'lucide-react'
import {
  getVehicleForm,
  type VehicleForm,
  type VehicleFormErrors,
} from '../../../helpers/vehicleForm'
import { formatPlate } from '../../../helpers/vehicles'
import Button from '../../common/Button'
import IconButton from '../../common/IconButton'
import VehicleFields from './VehicleFields'

interface ClientVehiclesFieldProps {
  rows: VehicleForm[]
  errors: VehicleFormErrors
  onChange: (rows: VehicleForm[]) => void
}

/** The vehicles inside the client's form. They are saved together with the client. */
export default function ClientVehiclesField({ rows, errors, onChange }: ClientVehiclesFieldProps) {
  const updateRow = (key: number, values: Partial<VehicleForm>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...values } : row)))

  const addRow = () =>
    onChange([...rows, getVehicleForm(null, Math.max(0, ...rows.map((row) => row.key)) + 1)])

  const removeRow = (row: VehicleForm) => {
    // A new one was never saved, so there is nothing to undo.
    if (row.vehicle_id === null) {
      onChange(rows.filter((other) => other.key !== row.key))
    } else {
      updateRow(row.key, { is_removed: true })
    }
  }

  return (
    <fieldset className="mb-4">
      <legend className="mb-3 flex w-full items-center gap-1.5 border-t border-line pt-4 text-sm font-bold">
        <Car size={16} /> Vehicles (optional)
      </legend>
      <ul className="space-y-3">
        {rows.map((row, index) => (
          <li key={row.key}>
            {row.is_removed ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-page py-0.5 pr-1 pl-3 text-sm text-muted">
                <span>
                  <s>{formatPlate(row)}</s> will be removed
                </span>
                <IconButton
                  label={`Keep ${formatPlate(row)}`}
                  onClick={() => updateRow(row.key, { is_removed: false })}
                >
                  <Undo2 size={18} />
                </IconButton>
              </div>
            ) : (
              <div
                role="group"
                aria-label={`Vehicle ${index + 1}`}
                className="rounded-lg border border-line bg-slate-50 px-3.5 pt-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-muted">
                    {row.vehicle_id === null ? 'New vehicle' : `Vehicle ${index + 1}`}
                  </span>
                  <Button variant="dangerSoft" size="small" onClick={() => removeRow(row)}>
                    <Trash2 size={13} /> Remove
                  </Button>
                </div>
                <VehicleFields
                  form={row}
                  errors={errors[row.key] ?? {}}
                  onChange={(values) => updateRow(row.key, values)}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      <Button variant="secondary" className={rows.length > 0 ? 'mt-3' : ''} onClick={addRow}>
        <Plus size={16} /> Add vehicle
      </Button>
    </fieldset>
  )
}
