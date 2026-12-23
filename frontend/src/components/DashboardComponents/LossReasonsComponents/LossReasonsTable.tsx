import { useState } from 'react'
import { useGetLossReasonsQuery } from '../../../clients/lossReasonApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import type { LossReason } from '../../../types/lossReasonTypes'
import type { Service } from '../../../types/serviceTypes'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import Select from '../../common/Select'
import TableHead from '../../common/TableHead'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import LossReasonRow from './LossReasonRow'

export default function LossReasonsTable({ onEdit }: { onEdit: (lossReason: LossReason) => void }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  // null = no filter.
  const [service, setService] = useState<Service | null>(null)
  const [isActive, setIsActive] = useState<boolean | null>(null)
  const { data, error, isFetching } = useGetLossReasonsQuery({
    page,
    search: search || undefined,
    service_id: service?.service_id,
    is_active: isActive ?? undefined,
  })
  const isFiltered = search !== '' || service !== null || isActive !== null

  return (
    <section aria-label="Loss reasons">
      <div className="mb-4 flex flex-wrap gap-3">
        <Input type="search" aria-label="Search loss reasons" placeholder="Search by reason..." className="sm:max-w-72" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        <div className="w-full sm:max-w-56">
          <ServiceSelect
            value={service}
            noneText="Any service"
            onChange={(chosen) => {
              setService(chosen)
              setPage(1)
            }}
          />
        </div>
        <Select
          aria-label="Show"
          className="sm:max-w-44"
          value={isActive === null ? '' : String(isActive)}
          onChange={(event) => {
            setIsActive(event.target.value === '' ? null : event.target.value === 'true')
            setPage(1)
          }}
        >
          <option value="">All reasons</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
      </div>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText={isFiltered ? 'Nothing found.' : 'No loss reasons yet. Add the first one.'}>
        {(lossReasons) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Reason', 'Used for', 'State', 'Actions']} />
            <tbody>
              {lossReasons.map((lossReason) => (
                <LossReasonRow key={lossReason.loss_reason_id} lossReason={lossReason} onEdit={() => onEdit(lossReason)} />
              ))}
            </tbody>
          </table>
        )}
      </PagedList>
      <p className="mt-3 text-sm text-muted">A reason that lost leads already use cannot be deleted. Deactivate it instead: old leads keep it, and newly lost leads cannot choose it.</p>
    </section>
  )
}
