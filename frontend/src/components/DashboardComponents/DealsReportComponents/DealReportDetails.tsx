import { formatLocalDay } from '../../../helpers/dates'
import type { DealReportItem } from '../../../types/reportTypes'

/** Everything about a deal that does not fit in its row. */
export default function DealReportDetails({ deal }: { deal: DealReportItem }) {
  const { client, vehicle } = deal
  const items = [
    { label: 'Email', text: client.email },
    { label: 'Car', text: vehicle && [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(' ') },
    { label: 'Lead added', text: formatLocalDay(deal.lead_created_at) },
    { label: 'Invoice sent on', text: formatLocalDay(deal.invoice_sent_at) },
  ]
  // Long texts take the whole width, and only when there is something to read.
  const texts = [
    { label: 'Cancel reason', text: deal.cancel_reason },
    { label: 'Notes', text: deal.notes },
  ].filter((item) => item.text)

  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{item.label}</dt>
          <dd className="mt-0.5 wrap-anywhere">{item.text || '—'}</dd>
        </div>
      ))}
      {texts.map((item) => (
        <div key={item.label} className="col-span-full min-w-0">
          <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{item.label}</dt>
          <dd className="mt-0.5 wrap-anywhere whitespace-pre-line">{item.text}</dd>
        </div>
      ))}
    </dl>
  )
}
