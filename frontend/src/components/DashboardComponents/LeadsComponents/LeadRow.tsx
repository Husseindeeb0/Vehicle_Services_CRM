import { Briefcase, Handshake, MessageCircle, Pencil, Trash } from 'lucide-react'
import { useConvertLeadMutation, useDeleteLeadMutation } from '../../../clients/leadApi'
import { confirmAction, confirmDelete, showError, showSuccess } from '../../../helpers/alerts'
import { formatAmount } from '../../../helpers/amounts'
import { formatDay } from '../../../helpers/dates'
import { getErrorMessage } from '../../../store'
import type { Lead } from '../../../types/leadTypes'
import type { Status } from '../../../types/statusTypes'
import Badge from '../../common/Badge'
import Button from '../../common/Button'
import IconButton from '../../common/IconButton'
import ClientAndServiceCells from './ClientAndServiceCells'
import RecordStatusCell from './RecordStatusCell'

interface LeadRowProps {
  lead: Lead
  /** All lead statuses. */
  statuses: Status[]
  /** The admin chose another status. It is not saved yet. */
  onStatusChange: (status: Status) => void
  onEdit: () => void
  onWhatsApp: () => void
  onOpenDeal: (dealId: number) => void
}

export default function LeadRow({ lead, statuses, onStatusChange, onEdit, onWhatsApp, onOpenDeal }: LeadRowProps) {
  const [convertLead, { isLoading: isConverting }] = useConvertLeadMutation()
  const [deleteLead] = useDeleteLeadMutation()
  const { lead_id, client, service, deal_id } = lead
  const name = `${client.full_name}'s ${service.name} lead`
  const isOpen = lead.closed_at === null
  const isLost = lead.status.system_key === 'lost'

  const handleConvert = async () => {
    const isConfirmed = await confirmAction({
      title: 'Convert to a deal?',
      message: `${name} becomes won, and its deal opens so you can add the expiry date and the invoice. This cannot be undone.`,
      confirmLabel: 'Convert',
      isDanger: false,
    })
    if (!isConfirmed) {
      return
    }

    try {
      const won = await convertLead(lead_id).unwrap()
      if (won.deal_id !== null) {
        onOpenDeal(won.deal_id)
      }
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const handleDelete = async () => {
    if (!(await confirmDelete(`${name} will be permanently deleted. If the client only lost interest, mark it as lost instead.`))) {
      return
    }

    try {
      await deleteLead(lead_id).unwrap()
      showSuccess('Lead deleted')
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-slate-50">
      <ClientAndServiceCells record={lead} />
      {/* Won comes only from converting, and a won lead keeps its status. */}
      <RecordStatusCell
        label={`Status of ${name}`}
        status={lead.status}
        options={lead.status.system_key === 'won' ? [] : statuses.filter((status) => status.system_key !== 'won')}
        reason={lead.loss_reason?.name}
        onChange={onStatusChange}
      />
      <td className="px-4 py-3 whitespace-nowrap">{formatAmount(lead.amount)}</td>
      <td data-label="Due:" className="px-4 py-3 whitespace-nowrap">
        {formatDay(lead.due_date)}
        {lead.is_overdue && (
          <p className="mt-1">
            <Badge tone="red">Overdue</Badge>
          </p>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center whitespace-nowrap">
          {/* A lost lead has neither: it must be reopened first, by editing its status. */}
          {isOpen && (
            <Button variant="successSoft" size="small" className="mr-1" title={`Convert ${name} to a deal`} aria-label={`Convert ${name} to a deal`} disabled={isConverting} onClick={handleConvert}>
              {/* Only the icon while the table has little space. */}
              <Handshake size={14} /> <span className="@max-4xl:hidden @max-2xl:inline">Convert</span>
            </Button>
          )}
          {deal_id !== null && (
            <Button variant="secondary" size="small" className="mr-1" title={`Open the deal of ${name}`} aria-label={`Open the deal of ${name}`} onClick={() => onOpenDeal(deal_id)}>
              <Briefcase size={14} /> <span className="@max-4xl:hidden @max-2xl:inline">Open deal</span>
            </Button>
          )}
          <IconButton label={isLost ? `No WhatsApp: ${name} is lost` : `Send WhatsApp about ${name}`} disabled={isLost} onClick={onWhatsApp}>
            <MessageCircle size={18} />
          </IconButton>
          <IconButton label={`Edit ${name}`} onClick={onEdit}>
            <Pencil size={18} />
          </IconButton>
          {/* The backend refuses to delete a lead that has a deal, so it is not offered. */}
          {deal_id === null && (
            <IconButton label={`Delete ${name}`} className="hover:text-danger" onClick={handleDelete}>
              <Trash size={18} />
            </IconButton>
          )}
        </div>
      </td>
    </tr>
  )
}
