import { Link } from 'react-router-dom'
import { useGetClientsQuery } from '../../../clients/clientApi'
import { formatDay } from '../../../helpers/dates'
import { formatPlate } from '../../../helpers/vehicles'
import Badge from '../../common/Badge'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import Table from '../../common/Table'

interface ClientsReportTableProps {
  page: number
  onPageChange: (page: number) => void
  searchInput: string
  onSearchChange: (text: string) => void
  /** The text the list is searched for, which follows searchInput when the typing stops. */
  search: string
}

/** All clients that are not archived, while none is chosen. A name opens the client's own report. */
export default function ClientsReportTable({
  page,
  onPageChange,
  searchInput,
  onSearchChange,
  search,
}: ClientsReportTableProps) {
  const { data, error, isFetching } = useGetClientsQuery({ page, search: search || undefined })

  return (
    <section aria-label="All clients">
      <Input
        type="search"
        aria-label="Search clients"
        placeholder="Search by name, phone, email, or plate..."
        className="mb-4 sm:max-w-96"
        value={searchInput}
        onChange={(event) => onSearchChange(event.target.value)}
      />
      <PagedList
        data={data}
        error={error}
        isFetching={isFetching}
        onPageChange={onPageChange}
        emptyText="No clients found."
      >
        {(clients) => (
          <Table columns={['Client', 'Phone', 'Vehicles', 'Status', 'Follow-up']}>
            {clients.map((client) => (
              <tr
                key={client.client_id}
                className="border-b border-line last:border-b-0 hover:bg-slate-50"
              >
                <td className="px-4 py-3 wrap-anywhere">
                  <Link
                    to={`/reports/clients?client=${client.client_id}`}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    {client.full_name}
                  </Link>
                  {client.email && <p className="text-xs text-muted">{client.email}</p>}
                </td>
                <td className="px-4 py-3">{client.phone}</td>
                <td className="px-4 py-3" data-label="Vehicles:">
                  {client.vehicles?.map(formatPlate).join(', ') || '—'}
                </td>
                <td className="px-4 py-3">
                  <Badge>{client.status?.name ?? `Status #${client.status_id}`}</Badge>
                </td>
                <td className="px-4 py-3 whitespace-nowrap" data-label="Follow-up:">
                  {formatDay(client.follow_up_date)}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </PagedList>
    </section>
  )
}
