import type { Client } from '../../../clients/clientApi'
import { formatDay } from '../../../helpers/dates'

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words whitespace-pre-wrap">{value}</dd>
    </div>
  )
}

export default function ClientInfo({ client }: { client: Client }) {
  return (
    <dl className="mb-5 grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
      <InfoItem label="Phone" value={client.phone} />
      <InfoItem label="Email" value={client.email || '—'} />
      <InfoItem label="Address" value={client.address || '—'} />
      <InfoItem label="Follow-up Date" value={formatDay(client.follow_up_date)} />
      {client.notes && (
        <div className="sm:col-span-2 lg:col-span-4">
          <InfoItem label="Notes" value={client.notes} />
        </div>
      )}
    </dl>
  )
}
