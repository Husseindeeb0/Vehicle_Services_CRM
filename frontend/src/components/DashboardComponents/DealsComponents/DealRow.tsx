import { MessageCircle, Pencil } from 'lucide-react'
import { formatAmount } from '../../../helpers/amounts'
import { daysUntil } from '../../../helpers/dates'
import { getDealStatusBlock } from '../../../helpers/dealStatus'
import type { Deal } from '../../../types/dealTypes'
import type { Status } from '../../../types/statusTypes'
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

  // Nothing to write about any more. The backend refuses it too.
  const isCancelled = deal.status.system_key === 'cancelled'
  const isExpired = deal.expires_at !== null && daysUntil(deal.expires_at) < 0

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-slate-50">
      <ClientAndServiceCells record={deal} />
      <RecordStatusCell
        label={`Status of ${name}`}
        status={deal.status}
        options={statuses}
        getBlock={(status) => getDealStatusBlock(deal, status)}
        reason={deal.cancel_reason}
        onChange={onStatusChange}
      />
      <td className="px-4 py-3 whitespace-nowrap">{formatAmount(deal.amount)}</td>
      <td data-label="Expires:" className="px-4 py-3 whitespace-nowrap">
        <DealExpiry deal={deal} />
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <IconButton
          label={isCancelled || isExpired ? `No WhatsApp: ${name} ${isCancelled ? 'is cancelled' : 'has expired'}` : `Send WhatsApp about ${name}`}
          disabled={isCancelled || isExpired}
          onClick={onWhatsApp}
        >
          <MessageCircle size={18} />
        </IconButton>
        <IconButton label={`Edit ${name}`} onClick={onEdit}>
          <Pencil size={18} />
        </IconButton>
      </td>
    </tr>
  )
}
