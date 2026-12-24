import { Archive, Eye, MessageCircle, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Client } from '../../../clients/clientApi'
import { formatDay } from '../../../helpers/dates'
import Badge from '../../common/Badge'
import Button from '../../common/Button'
import { buttonClass } from '../../../helpers/buttonClass'
import VehicleSummary from './VehicleSummary'

interface ClientRowProps {
  client: Client
  onEdit: () => void
  onWhatsApp: () => void
  onArchive: () => void
}

export default function ClientRow({ client, onEdit, onWhatsApp, onArchive }: ClientRowProps) {
  return (
    <tr className={`border-b border-line last:border-b-0 hover:bg-slate-50 ${client.archived_at ? 'bg-slate-50 opacity-60' : ''}`}>
      <td className="px-4 py-3.5 wrap-anywhere">
        <Link to={`/clients/${client.client_id}`} className="font-semibold text-blue-600 hover:underline">
          {client.full_name}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
          {client.email && <span>{client.email}</span>}
          {client.welcome_sent_at && <Badge tone="green">Welcome sent</Badge>}
          {client.archived_at && <Badge tone="amber">Archived</Badge>}
        </div>
      </td>
      <td className="px-4 py-3.5">{client.phone}</td>
      <td className="px-4 py-3.5">
        <VehicleSummary vehicles={client.vehicles ?? []} />
      </td>
      <td className="px-4 py-3.5">
        <Badge>{client.status?.name ?? `Status #${client.status_id}`}</Badge>
      </td>
      <td data-label="Follow-up:" className="px-4 py-3.5 whitespace-nowrap">{formatDay(client.follow_up_date)}</td>
      <td className="px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link to={`/clients/${client.client_id}`} className={buttonClass({ variant: 'secondary', size: 'small' })}>
            <Eye size={14} /> Details
          </Link>
          <Button variant="secondary" size="small" onClick={onEdit}>
            <Pencil size={14} /> Edit
          </Button>
          {!client.archived_at && (
            <>
              <Button variant="successSoft" size="small" onClick={onWhatsApp}>
                <MessageCircle size={14} /> WhatsApp
              </Button>
              <Button variant="dangerSoft" size="small" onClick={onArchive}>
                <Archive size={14} /> Archive
              </Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}
