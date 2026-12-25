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
  /** Why a status cannot be chosen now, shown next to its name. undefined = it can. */
  getBlock?: (status: Status) => string | undefined
  /** Why it was lost or cancelled. */
  reason?: string | null
  /** The admin chose another status. The list keeps showing the saved one until the change is confirmed. */
  onChange: (status: Status) => void
}

/** The status of a lead or deal. It looks like StatusBadge, but another status can be chosen in it. */
export default function RecordStatusCell({ label, status, options, getBlock, reason, onChange }: RecordStatusCellProps) {
  return (
    <td className="max-w-52 px-4 py-3">
      {options.length === 0 ? (
        <span className="whitespace-nowrap">
          <StatusBadge status={status} />
        </span>
      ) : (
        <span className="relative inline-flex max-w-full items-center">
          <span aria-hidden className="pointer-events-none absolute left-2.5 size-2 rounded-full bg-slate-300" style={{ backgroundColor: status.color ?? undefined }} />
          <select
            aria-label={label}
            title={status.name}
            value={status.status_id}
            onChange={(event) => {
              const chosen = options.find((option) => option.status_id === Number(event.target.value))
              if (chosen) {
                onChange(chosen)
              }
            }}
            className="field-sizing-content max-w-full cursor-pointer appearance-none truncate rounded-full border border-line bg-surface py-0.5 pr-6 pl-6 text-xs font-medium transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary-soft"
          >
            {options.map((option) => {
              const block = getBlock?.(option)

              return (
                <option key={option.status_id} value={option.status_id} disabled={block !== undefined}>
                  {block ? `${option.name} (${block})` : option.name}
                </option>
              )
            })}
          </select>
          <ChevronDown aria-hidden size={14} className="pointer-events-none absolute right-2 text-muted" />
        </span>
      )}
      {/* One line, so a long reason does not make the row bigger. The edit window shows all of it. */}
      {reason && (
        <p title={reason} className="mt-1 truncate text-xs text-muted">
          {reason}
        </p>
      )}
    </td>
  )
}
