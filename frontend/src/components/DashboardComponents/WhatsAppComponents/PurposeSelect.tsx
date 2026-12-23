import type { MessagePurpose } from '../../../clients/messageTemplateApi'
import Select from '../../common/Select'
import { MESSAGE_PURPOSES } from '../../../constants/messagePurposes'

interface PurposeSelectProps {
  value: MessagePurpose
  onChange: (purpose: MessagePurpose) => void
}

export default function PurposeSelect({ value, onChange }: PurposeSelectProps) {
  return (
    <Select value={value} onChange={(event) => onChange(event.target.value as MessagePurpose)}>
      {Object.entries(MESSAGE_PURPOSES).map(([purpose, { label }]) => (
        <option key={purpose} value={purpose}>
          {label}
        </option>
      ))}
    </Select>
  )
}
