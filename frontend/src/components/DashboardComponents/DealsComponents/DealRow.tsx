import { MessageCircle, Pencil } from 'lucide-react'
import { formatAmount } from '../../../helpers/amounts'
import { formatLocalDay } from '../../../helpers/dates'
import type { Deal } from '../../../types/dealTypes'
import type { Status } from '../../../types/statusTypes'
import Badge from '../../common/Badge'
import IconButton from '../../common/IconButton'
import ClientAndServiceCells from '../LeadsComponents/ClientAndServiceCells'
import RecordStatusCell from '../LeadsComponents/RecordStatusCell'
import DealExpiry from './DealExpiry'

interface DealRowProps {
  deal: Deal
  /** All deal statuses. */
  statuses: Status[]
  /** The admin chose another status. It is not saved yet. */
  onStatusChange: (status: Status) => void
  onEdit: () => void
  onWhatsApp: () => void
}

export default function DealRow({ deal, statuses, onStatusChange, onEdit, onWhatsApp }: DealRowProps) {
  const name = `${deal.client.full_name}'s ${deal.service.name} deal`

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-slate-50">
      <ClientAndServiceCells record={deal} />
      <RecordStatusCell label={`Status of ${name}`} status={deal.status} options={statuses} reason={deal.cancel_reason} onChange={onStatusChange} />
      <td className="px-4 py-3 whitespace-nowrap">{formatAmount(deal.amount)}</td>
      <td className="px-4 py-3 whitespace-nowrap">
        <Badge tone={deal.is_invoice_sent ? 'green' : 'gray'}>{deal.is_invoice_sent ? 'Sent' : 'Not sent'}</Badge>
        {deal.is_invoice_sent && <p className="mt-1 text-xs text-muted">{formatLocalDay(deal.invoice_sent_at)}</p>}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <DealExpiry deal={deal} />
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <IconButton label={`Send WhatsApp about ${name}`} onClick={onWhatsApp}>
          <MessageCircle size={18} />
        </IconButton>
        <IconButton label={`Edit ${name}`} onClick={onEdit}>
          <Pencil size={18} />
        </IconButton>
      </td>
    </tr>
  )
}
