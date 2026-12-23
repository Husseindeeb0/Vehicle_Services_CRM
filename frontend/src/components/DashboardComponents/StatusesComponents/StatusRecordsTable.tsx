import { useGetStatusRecordsQuery } from '../../../clients/statusApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import { getErrorMessage } from '../../../store'
import type { Status } from '../../../types/statusTypes'
import Input from '../../common/Input'
import Loader from '../../common/Loader'
import Pagination from '../../common/Pagination'
import StatusSelect from './StatusSelect'

interface StatusRecordsTableProps {
  status: Status
  options: Status[]
  replacementId: number | null
  changes: Record<number, number>
  onChange: (recordId: number, statusId: number | null) => void
}

/** The clients, leads or deals of a status that will be deleted, each with an optional new status of its own. */
export default function StatusRecordsTable({ status, options, replacementId, changes, onChange }: StatusRecordsTableProps) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const { data: records, isFetching, error } = useGetStatusRecordsQuery({ status_id: status.status_id, page, search: search || undefined })
  const isClient = status.type === 'client'
  const replacement = options.find((option) => option.status_id === replacementId)

  return (
    <section aria-label="Different status for some" className="mb-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Or a different one for some of them</h3>
        <Input type="search" aria-label="Search by client name" placeholder="Search by client name..." className="sm:max-w-56" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
      </div>

      <div className="rounded-lg border border-line">
        {error && (
          <p role="alert" className="p-4 text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        )}
        {!error && !records && <Loader layout="small" />}
        {!error && records?.data.length === 0 && <p className="p-4 text-sm text-muted">Nothing found.</p>}

        {!error && records && records.data.length > 0 && (
          <>
            <div className={`overflow-x-auto transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>
                    <th className="px-4 py-2 font-medium">Client</th>
                    {!isClient && <th className="px-4 py-2 font-medium">Service</th>}
                    {!isClient && <th className="px-4 py-2 font-medium">Plate</th>}
                    <th className="px-4 py-2 font-medium">New status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.data.map((record) => (
                    <tr key={record.record_id} className="border-b border-line last:border-0">
                      <td className="px-4 py-2">{record.client_name}</td>
                      {!isClient && <td className="px-4 py-2">{record.service_name}</td>}
                      {!isClient && <td className="px-4 py-2 whitespace-nowrap">{record.plate_number ?? '—'}</td>}
                      <td className="min-w-44 px-4 py-2">
                        <StatusSelect
                          label={`New status for ${record.client_name}`}
                          options={options}
                          value={changes[record.record_id] ?? null}
                          emptyLabel={replacement ? `Same as all (${replacement.name})` : 'Choose...'}
                          onChange={(statusId) => onChange(record.record_id, statusId)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={records.meta} onPageChange={setPage} />
          </>
        )}
      </div>
    </section>
  )
}
