import { useState, type MouseEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { formatAmount } from '../../../helpers/amounts'
import { formatLocalDay } from '../../../helpers/dates'
import type { DealReportItem } from '../../../types/reportTypes'
import Badge from '../../common/Badge'
import DealExpiry from '../DealsComponents/DealExpiry'
import ClientAndServiceCells from '../LeadsComponents/ClientAndServiceCells'
import StatusBadge from '../StatusesComponents/StatusBadge'
import DealReportDetails from './DealReportDetails'

/** One deal. Clicking it opens the rest of its details below, so the table needs no sideways scrollbar. */
export default function DealReportRow({ deal, columnCount }: { deal: DealReportItem; columnCount: number }) {
  const [isOpen, setIsOpen] = useState(false)

  const handleClick = (event: MouseEvent) => {
    // The client's name opens the client.
    if (!(event.target as Element).closest('a')) {
      setIsOpen(!isOpen)
    }
  }

  return (
    <>
      <tr className={`cursor-pointer border-line hover:bg-slate-50 ${isOpen ? '' : 'border-b last:border-b-0'}`} onClick={handleClick}>
        <td className="px-4 py-3 whitespace-nowrap">
          {/* For the keyboard. Its click also reaches the row, which opens the details. */}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`Details of deal ${deal.deal_id}`}
            className="flex cursor-pointer items-center gap-2 rounded text-left focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ChevronDown aria-hidden size={16} className={`text-muted transition-transform ${isOpen ? '' : '-rotate-90'}`} />
            <span>
              {formatLocalDay(deal.created_at)}
              <span className="mt-0.5 block text-xs text-muted">#{deal.deal_id}</span>
            </span>
          </button>
        </td>
        <ClientAndServiceCells record={deal} />
        <td className="px-4 py-3">
          <StatusBadge status={deal.status} />
        </td>
        <td className="px-4 py-3 whitespace-nowrap">{formatAmount(deal.amount)}</td>
        <td data-label="Invoice:" className="px-4 py-3">
          <Badge tone={deal.is_invoice_sent ? 'green' : 'gray'}>{deal.is_invoice_sent ? 'Sent' : 'Not sent'}</Badge>
        </td>
        <td data-label="Expires:" className="px-4 py-3 whitespace-nowrap">
          <DealExpiry deal={deal} />
        </td>
      </tr>
      {isOpen && (
        <tr className="border-b border-line bg-slate-50 last:border-b-0">
          <td colSpan={columnCount} className="px-4 pt-1 pb-4">
            <DealReportDetails deal={deal} />
          </td>
        </tr>
      )}
    </>
  )
}
