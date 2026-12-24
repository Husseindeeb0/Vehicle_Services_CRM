import { Car } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGetClientQuery, type Client } from '../../../clients/clientApi'
import { formatDay } from '../../../helpers/dates'
import { formatPlate } from '../../../helpers/vehicles'
import Badge from '../../common/Badge'

/** The client's personal data and vehicles. */
export default function ClientReportProfile({ client: chosenClient }: { client: Client }) {
  // The dropdown's client is shown until the full one, with all vehicles, arrives.
  const { data } = useGetClientQuery(chosenClient.client_id)
  const client = data?.data ?? chosenClient

  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">{client.full_name}</h2>
          <p className="text-xs text-muted">Personal Data &amp; Vehicles</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="blue">{client.status?.name ?? `Status #${client.status_id}`}</Badge>
          <Link
            to={`/clients/${client.client_id}`}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Open Profile →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Phone</p>
          <p className="text-sm font-medium text-ink">{client.phone}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Email</p>
          <p className="text-sm font-medium text-ink">{client.email || '—'}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Address</p>
          <p className="text-sm font-medium text-ink">{client.address || '—'}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Follow-up Date</p>
          <p className="text-sm font-medium text-ink">
            {client.follow_up_date ? formatDay(client.follow_up_date) : '—'}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          <Car size={14} /> Vehicles ({client.vehicles?.length ?? 0})
        </p>
        {client.vehicles && client.vehicles.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {client.vehicles.map((v) => (
              <span
                key={v.vehicle_id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-3 py-1 text-xs font-medium text-ink"
              >
                <strong>{formatPlate(v)}</strong>
                {(v.make || v.model) && (
                  <span className="text-muted">• {[v.make, v.model].filter(Boolean).join(' ')}</span>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted">No vehicles registered.</p>
        )}
      </div>
    </section>
  )
}
