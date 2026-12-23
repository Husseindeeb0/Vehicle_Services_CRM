import FormField from '../../common/FormField'
import Input from '../../common/Input'
import type { VehicleForm } from '../../../helpers/vehicleForm'

interface VehicleFieldsProps {
  form: VehicleForm
  errors: Record<string, string>
  /** False when the whole vehicle is optional, as for a new client. */
  isPlateRequired: boolean
  onChange: (form: VehicleForm) => void
}

/** The vehicle inputs, for a new client's first vehicle and for the vehicles of a client. */
export default function VehicleFields({ form, errors, isPlateRequired, onChange }: VehicleFieldsProps) {
  const set = (values: Partial<VehicleForm>) => onChange({ ...form, ...values })

  return (
    <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
      <FormField label="Plate Code" error={errors.plate_code}>
        <Input placeholder="B" maxLength={5} value={form.plate_code} onChange={(event) => set({ plate_code: event.target.value })} />
      </FormField>
      <FormField label={isPlateRequired ? 'Plate Number *' : 'Plate Number'} error={errors.plate_number}>
        <Input placeholder="123456" maxLength={10} required={isPlateRequired} value={form.plate_number} onChange={(event) => set({ plate_number: event.target.value })} />
      </FormField>
      <FormField label="Make" error={errors.make}>
        <Input placeholder="Toyota" maxLength={50} value={form.make} onChange={(event) => set({ make: event.target.value })} />
      </FormField>
      <FormField label="Model" error={errors.model}>
        <Input placeholder="Corolla" maxLength={50} value={form.model} onChange={(event) => set({ model: event.target.value })} />
      </FormField>
      <FormField label="Year" error={errors.year}>
        <Input type="number" min={1900} max={2100} placeholder="2022" value={form.year} onChange={(event) => set({ year: event.target.value })} />
      </FormField>
      <FormField label="Color" error={errors.color}>
        <Input placeholder="White" maxLength={30} value={form.color} onChange={(event) => set({ color: event.target.value })} />
      </FormField>
    </div>
  )
}
