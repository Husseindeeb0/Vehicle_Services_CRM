import { formatPlate } from '../../../helpers/vehicles'
import type { ClientAndService } from '../../../types/leadTypes'

/** What a form shows but cannot change: who the lead or deal is for, and what they want. */
export default function RecordSummary({ record }: { record: ClientAndService }) {
  const items = [
    { label: 'Client', text: record.client.full_name },
    { label: 'Vehicle', text: record.vehicle ? formatPlate(record.vehicle) : 'No vehicle' },
    { label: 'Service', text: [record.service.name, record.sub_service?.name].filter(Boolean).join(' · ') },
  ]

  return (
    <dl className="mb-4 grid grid-cols-1 gap-3 rounded-lg bg-page px-4 py-3 text-sm sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{item.label}</dt>
          <dd className="font-medium break-words">{item.text}</dd>
        </div>
      ))}
    </dl>
  )
}
