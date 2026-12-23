import type { MessagePurpose } from '../../../clients/messageTemplateApi'
import Select from '../../common/Select'
import { MESSAGE_PURPOSES } from '../../../constants/messagePurposes'

interface PurposeFilterProps {
  /** undefined = all purposes. */
  value: MessagePurpose | undefined
  onChange: (purpose: MessagePurpose | undefined) => void
}

export default function PurposeFilter({ value, onChange }: PurposeFilterProps) {
  return (
    <Select aria-label="Purpose" className="sm:max-w-44" value={value ?? ''} onChange={(event) => onChange((event.target.value || undefined) as MessagePurpose | undefined)}>
      <option value="">All Purposes</option>
      {Object.entries(MESSAGE_PURPOSES).map(([purpose, { label }]) => (
        <option key={purpose} value={purpose}>
          {label}
        </option>
      ))}
    </Select>
  )
}
