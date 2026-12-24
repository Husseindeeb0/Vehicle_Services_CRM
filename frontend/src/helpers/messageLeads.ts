import type { MessageLead } from '../clients/whatsappMessageApi'
import { formatPlate } from './vehicles'

/** Such as "Deal #4 — Insurance, Compulsory · B 201 · expires 2027-01-20". */
export function getMessageLeadText({ lead_id, deal_id, service, sub_service, vehicle, expires_at }: MessageLead): string {
  const title = deal_id === null ? `Lead #${lead_id}` : `Deal #${deal_id}`
  const serviceName = sub_service ? `${service.name}, ${sub_service.name}` : service.name

  return [`${title} — ${serviceName}`, vehicle && formatPlate(vehicle), expires_at && `expires ${expires_at}`].filter(Boolean).join(' · ')
}
