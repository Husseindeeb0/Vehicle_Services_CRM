import type { StatusType } from '../../../types/statusTypes'
import { STATUS_TYPES, statusTypeLabels } from '../../../helpers/statusTypeLabels'

interface StatusTypeTabsProps {
  type: StatusType
  onChange: (type: StatusType) => void
}

/** Whose statuses the page shows: of clients, leads or deals. */
export default function StatusTypeTabs({ type, onChange }: StatusTypeTabsProps) {
  return (
    <div role="group" aria-label="Status type" className="mb-4 inline-flex rounded-lg border border-line bg-surface p-1">
      {STATUS_TYPES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === type}
          onClick={() => onChange(option)}
          className={`cursor-pointer rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${option === type ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}
        >
          {statusTypeLabels[option]}
        </button>
      ))}
    </div>
  )
}
