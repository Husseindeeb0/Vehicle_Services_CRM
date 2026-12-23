import { ChevronDown } from 'lucide-react'
import type { RecordStatus } from '../../../types/leadTypes'
import type { Status } from '../../../types/statusTypes'
import StatusBadge from '../StatusesComponents/StatusBadge'

interface RecordStatusCellProps {
  /** For screen readers: whose status this is. */
  label: string
  status: RecordStatus
  /** The statuses to choose from. Empty = the status cannot be changed here. */
  options: Status[]
  /** Why it was lost or cancelled. */
  reason?: string | null
  /** The admin chose another status. The list keeps showing the saved one until the change is confirmed. */
  onChange: (status: Status) => void
}

/** The status of a lead or deal. It looks like StatusBadge, but another status can be chosen in it. */
export default function RecordStatusCell({ label, status, options, reason, onChange }: RecordStatusCellProps) {
  return (
    <td className="max-w-64 px-4 py-3">
      {options.length === 0 ? (
        <span className="whitespace-nowrap">
          <StatusBadge status={status} />
        </span>
      ) : (
        <span className="relative inline-flex items-center">
          <span aria-hidden className="pointer-events-none absolute left-3 size-2.5 rounded-full bg-slate-300" style={{ backgroundColor: status.color ?? undefined }} />
          <select
            aria-label={label}
            value={status.status_id}
            onChange={(event) => {
              const chosen = options.find((option) => option.status_id === Number(event.target.value))
              if (chosen) {
                onChange(chosen)
              }
            }}
            className="field-sizing-content cursor-pointer appearance-none rounded-full border border-line bg-surface py-1 pr-7 pl-7.5 text-sm font-medium transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary-soft"
          >
            {options.map((option) => (
              <option key={option.status_id} value={option.status_id}>
                {option.name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden size={14} className="pointer-events-none absolute right-2.5 text-muted" />
        </span>
      )}
      {reason && <p className="mt-1 line-clamp-2 text-xs break-words text-muted">{reason}</p>}
    </td>
  )
}
