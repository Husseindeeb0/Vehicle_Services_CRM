import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Textarea from '../../common/Textarea'
import type { VehicleForm } from '../../../helpers/vehicleForm'

interface VehicleFieldsProps {
  form: VehicleForm
  errors: Record<string, string>
  onChange: (values: Partial<VehicleForm>) => void
}

/** The inputs of one vehicle. */
export default function VehicleFields({ form, errors, onChange }: VehicleFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
      <FormField label="Plate Code" error={errors.plate_code}>
        <Input placeholder="B" maxLength={5} value={form.plate_code} onChange={(event) => onChange({ plate_code: event.target.value })} />
      </FormField>
      <FormField label="Plate Number *" error={errors.plate_number}>
        <Input placeholder="123456" maxLength={10} required value={form.plate_number} onChange={(event) => onChange({ plate_number: event.target.value })} />
      </FormField>
      <FormField label="Make" error={errors.make}>
        <Input placeholder="Toyota" maxLength={50} value={form.make} onChange={(event) => onChange({ make: event.target.value })} />
      </FormField>
      <FormField label="Model" error={errors.model}>
        <Input placeholder="Corolla" maxLength={50} value={form.model} onChange={(event) => onChange({ model: event.target.value })} />
      </FormField>
      <FormField label="Year" error={errors.year}>
        <Input type="number" min={1900} max={2100} placeholder="2022" value={form.year} onChange={(event) => onChange({ year: event.target.value })} />
      </FormField>
      <FormField label="Color" error={errors.color}>
        <Input placeholder="White" maxLength={30} value={form.color} onChange={(event) => onChange({ color: event.target.value })} />
      </FormField>
      <div className="sm:col-span-2">
        <FormField label="Notes" error={errors.notes}>
          <Textarea rows={2} maxLength={2000} value={form.notes} onChange={(event) => onChange({ notes: event.target.value })} />
        </FormField>
      </div>
    </div>
  )
}
