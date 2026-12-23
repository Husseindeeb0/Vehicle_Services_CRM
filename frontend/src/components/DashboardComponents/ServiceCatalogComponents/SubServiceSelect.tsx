import type { SubService } from '../../../types/serviceTypes'
import Select from '../../common/Select'

interface SubServiceSelectProps {
  /** The sub-services that can be chosen. */
  options: SubService[]
  value: number | null
  isInvalid: boolean
  onChange: (subServiceId: number | null) => void
}

export default function SubServiceSelect({ options, value, isInvalid, onChange }: SubServiceSelectProps) {
  return (
    <Select aria-invalid={isInvalid} value={value ?? ''} onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}>
      <option value="">Select a sub-service...</option>
      {options.map((option) => (
        <option key={option.sub_service_id} value={option.sub_service_id}>
          {option.is_active ? option.name : `${option.name} (inactive)`}
        </option>
      ))}
    </Select>
  )
}
