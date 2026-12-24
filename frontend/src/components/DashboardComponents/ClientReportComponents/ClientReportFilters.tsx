import type { Service } from '../../../types/serviceTypes'
import type { Status } from '../../../types/statusTypes'
import Input from '../../common/Input'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import StatusSelect from '../StatusesComponents/StatusSelect'

interface ClientReportFiltersProps {
  /** What the search is for, such as "Search by plate...". */
  searchLabel: string
  searchInput: string
  onSearchChange: (text: string) => void
  service: Service | null
  onServiceChange: (service: Service | null) => void
  /** Left out for a list without statuses. */
  status?: { options: Status[]; value: number | null; onChange: (statusId: number | null) => void }
}

/** The search and filters above each list of the client report. */
export default function ClientReportFilters({ searchLabel, searchInput, onSearchChange, service, onServiceChange, status }: ClientReportFiltersProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Input type="search" aria-label={searchLabel} placeholder={searchLabel} className="sm:max-w-72" value={searchInput} onChange={(event) => onSearchChange(event.target.value)} />
      {status && (
        <div className="w-full sm:w-48">
          <StatusSelect label="Status" emptyLabel="All statuses" {...status} />
        </div>
      )}
      <div className="w-full sm:w-48">
        <ServiceSelect value={service} noneText="All services" onChange={onServiceChange} />
      </div>
    </div>
  )
}
