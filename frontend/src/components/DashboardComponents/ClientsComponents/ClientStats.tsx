import { useGetClientsQuery } from '../../../clients/clientApi'
import StatCard from '../../common/StatCard'

/** The totals come from the backend: a page of the list knows only its own 10 clients. */
export default function ClientStats({ showArchived }: { showArchived: boolean }) {
  // The first pages, exactly as the table asks for them, so both share one request.
  const active = useGetClientsQuery({ page: 1 }).data?.meta.total
  const all = useGetClientsQuery({ page: 1, include_archived: true }, { skip: !showArchived }).data?.meta.total
  const followUpsDue = useGetClientsQuery({ page: 1, follow_up_due: true }).data?.meta.total

  return (
    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Visible Clients" value={showArchived ? all : active} />
      <StatCard label="Active" value={active} />
      <StatCard label="Follow-Ups Due" value={followUpsDue} />
      {showArchived && <StatCard label="Archived" value={all !== undefined && active !== undefined ? all - active : undefined} />}
    </div>
  )
}
