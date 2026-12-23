import type { Status } from '../../../types/statusTypes'
import Select from '../../common/Select'

interface StatusSelectProps {
  options: Status[]
  value: number | null
  /** The first option, for no choice. */
  emptyLabel: string
  onChange: (statusId: number | null) => void
  /** Needed only without a visible label around it. */
  label?: string
}

export default function StatusSelect({ options, value, emptyLabel, onChange, label }: StatusSelectProps) {
  return (
    <Select aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}>
      <option value="">{emptyLabel}</option>
      {options.map((option) => (
        <option key={option.status_id} value={option.status_id}>
          {option.name}
        </option>
      ))}
    </Select>
  )
}
