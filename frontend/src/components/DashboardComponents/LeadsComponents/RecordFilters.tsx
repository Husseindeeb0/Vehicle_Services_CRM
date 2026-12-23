import type { ReactNode } from 'react'
import type { Service } from '../../../types/serviceTypes'
import type { Status, StatusType } from '../../../types/statusTypes'
import Input from '../../common/Input'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import StatusSelect from '../StatusesComponents/StatusSelect'

interface RecordFiltersProps {
  type: Exclude<StatusType, 'client'>
  searchInput: string
  onSearchChange: (text: string) => void
  /** null = no filter. */
  service: Service | null
  onServiceChange: (service: Service | null) => void
  /** The statuses to choose from. */
  statuses: Status[]
  /** null = no filter. */
  statusId: number | null
  onStatusChange: (statusId: number | null) => void
  /** The filters that only leads or only deals have. */
  children: ReactNode
}

/** The filters above the leads and the deals. */
export default function RecordFilters({ type, searchInput, onSearchChange, service, onServiceChange, statuses, statusId, onStatusChange, children }: RecordFiltersProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Input
        type="search"
        aria-label={`Search ${type}s`}
        placeholder="Search by client, phone, or plate..."
        className="sm:max-w-64"
        value={searchInput}
        onChange={(event) => onSearchChange(event.target.value)}
      />
      <div className="w-full sm:max-w-44">
        <ServiceSelect value={service} noneText="Any service" onChange={onServiceChange} />
      </div>
      <div className="w-full sm:max-w-40">
        <StatusSelect label="Status" options={statuses} value={statusId} emptyLabel="Any status" onChange={onStatusChange} />
      </div>
      {children}
    </div>
  )
}
