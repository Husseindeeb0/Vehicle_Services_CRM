import { useMemo, useState, type FormEvent } from 'react'
import { ExternalLink } from 'lucide-react'
import type { Client } from '../../../clients/clientApi'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import type { MessagePurpose, MessageTemplate } from '../../../clients/messageTemplateApi'
import { useLogWhatsAppMessageMutation, usePrepareWhatsAppMessageMutation } from '../../../clients/whatsappMessageApi'
import { buildWhatsAppUrl } from '../../../helpers/whatsapp'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Select from '../../common/Select'
import Textarea from '../../common/Textarea'
import ClientSelect from '../ClientsComponents/ClientSelect'
import TemplateSelect from './TemplateSelect'

export interface SendWhatsAppFormProps {
  /** Who gets the message. Left out: the admin chooses in the form. */
  client?: Client | null
  initialPurpose?: MessagePurpose
  /** What the message is about: the backend fills in its service and expiry date. */
  leadId?: number | null
  dealId?: number | null
  onClose: () => void
}

const UNFILLED_PLACEHOLDER_RE = /\{(client_name|name|plate_number|service|expires_at)\}/

/**
 * Two steps: "Open WhatsApp" opens the chat with the text already written, and the admin presses send there. Then
 * "Confirm & Save Log" records that it was sent.
 */
export default function SendWhatsAppForm({ client: fixedClient = null, leadId = null, dealId = null, onClose }: SendWhatsAppFormProps) {
  const [client, setClient] = useState<Client | null>(fixedClient)
  const [template, setTemplate] = useState<MessageTemplate | null>(null)
  const [phone, setPhone] = useState(fixedClient?.phone ?? '')
  const [body, setBody] = useState('')
  const isFixedContext = leadId !== null || dealId !== null
  // Format: 'general' | 'lead:<id>' | 'deal:<id>'
  const [contextKey, setContextKey] = useState<string>(
    dealId !== null ? `deal:${dealId}` : leadId !== null ? `lead:${leadId}` : 'general'
  )
  // With only a deal, the backend answers which lead it belongs to.
  const [resolvedLeadId, setResolvedLeadId] = useState<number | null>(leadId)
  const [isWhatsAppOpened, setIsWhatsAppOpened] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [prepareMessage, { isLoading: isPreparing }] = usePrepareWhatsAppMessageMutation()
  const [logMessage, { isLoading: isLogging }] = useLogWhatsAppMessageMutation()

  const { data: leadsData } = useGetLeadsQuery(
    { page: 1, client_id: client?.client_id },
    { skip: !client || isFixedContext }
  )
  const { data: dealsData } = useGetDealsQuery(
    { page: 1, client_id: client?.client_id },
    { skip: !client || isFixedContext }
  )

  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const openLeads = useMemo(
    () => (leadsData?.data ?? []).filter((lead) => lead.closed_at === null),
    [leadsData]
  )
  const activeDeals = useMemo(() => {
    return (dealsData?.data ?? []).filter(
      (deal) =>
        deal.status.system_key !== 'cancelled' &&
        (!deal.expires_at || deal.expires_at >= today)
    )
  }, [dealsData, today])

  const selectedLeadId =
    contextKey.startsWith('lead:') ? Number(contextKey.slice(5)) : leadId
  const selectedDealId =
    contextKey.startsWith('deal:') ? Number(contextKey.slice(5)) : dealId
  const isGeneral = !isFixedContext && contextKey === 'general'

  const canOpen = /\d/.test(phone) && body.trim() !== ''

  /** The backend writes the client's name, plate, service and date into the template. */
  const fillFromTemplate = async (
    forClient: Client,
    chosen: MessageTemplate,
    nextLeadId: number | null,
    nextDealId: number | null
  ) => {
    setErrorMessage(null)
    try {
      const { data } = await prepareMessage({
        client_id: forClient.client_id,
        message_template_id: chosen.message_template_id,
        lead_id: nextLeadId ?? undefined,
        deal_id: nextDealId ?? undefined,
      }).unwrap()
      setBody(data.body)
      setPhone(data.phone)
      if (data.lead_id !== null) {
        setResolvedLeadId(data.lead_id)
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    }
  }

  const handleClientChange = (chosen: Client | null) => {
    setClient(chosen)
    setPhone(chosen?.phone ?? '')
    if (!isFixedContext) {
      setContextKey('general')
      setTemplate(null)
      setResolvedLeadId(null)
    }
  }

  const handleContextChange = (nextKey: string) => {
    setContextKey(nextKey)
    const nextLeadId = nextKey.startsWith('lead:') ? Number(nextKey.slice(5)) : null
    const nextDealId = nextKey.startsWith('deal:') ? Number(nextKey.slice(5)) : null
    setResolvedLeadId(nextLeadId)
    if (nextKey === 'general') {
      setTemplate(null)
      return
    }
    if (client && template) {
      void fillFromTemplate(client, template, nextLeadId, nextDealId)
    }
  }

  const handleTemplateChange = (chosen: MessageTemplate | null) => {
    setTemplate(chosen)
    if (chosen && client) {
      void fillFromTemplate(client, chosen, selectedLeadId, selectedDealId)
    }
  }

  const handleOpenWhatsApp = async () => {
    setErrorMessage(null)
    if (!client) {
      setErrorMessage('Please select a client.')
      return
    }

    try {
      const { data } = await prepareMessage({
        client_id: client.client_id,
        message_template_id: template?.message_template_id ?? null,
        lead_id: selectedLeadId ?? resolvedLeadId ?? undefined,
        deal_id: selectedDealId ?? undefined,
        body,
      }).unwrap()
      setBody(data.body)

      if (UNFILLED_PLACEHOLDER_RE.test(data.body)) {
        setErrorMessage('Please replace any remaining {placeholder} in the message before opening WhatsApp.')
        return
      }

      setIsWhatsAppOpened(true)
      window.open(buildWhatsAppUrl(phone, data.body), '_blank', 'noopener,noreferrer')
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    if (!client) {
      setErrorMessage('Please select a client.')
      return
    }

    try {
      await logMessage({
        client_id: client.client_id,
        lead_id: selectedLeadId ?? resolvedLeadId,
        message_template_id: template?.message_template_id ?? null,
        phone: phone.trim(),
        body: body.trim(),
      }).unwrap()
      onClose()
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormError message={errorMessage} />

      {fixedClient ? (
        <div className="mb-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Client</p>
          <p className="text-sm font-medium">{fixedClient.full_name}</p>
        </div>
      ) : (
        <FormField label="Client *" error={fieldErrors.client_id} isGroup>
          <ClientSelect value={client} onChange={handleClientChange} />
        </FormField>
      )}

      {!isFixedContext && client && (
        <FormField label="Regarding (Lead / Deal)" isGroup>
          <Select value={contextKey} onChange={(event) => handleContextChange(event.target.value)}>
            <option value="general">General (no lead or deal)</option>
            {openLeads.map((lead) => (
              <option key={`lead-${lead.lead_id}`} value={`lead:${lead.lead_id}`}>
                Lead #{lead.lead_id} — {lead.service.name}
                {lead.vehicle ? ` (${[lead.vehicle.plate_code, lead.vehicle.plate_number].filter(Boolean).join(' ')})` : ''}
              </option>
            ))}
            {activeDeals.map((deal) => (
              <option key={`deal-${deal.deal_id}`} value={`deal:${deal.deal_id}`}>
                Deal #{deal.deal_id} — {deal.service.name}
                {deal.expires_at ? ` (Expires ${deal.expires_at})` : ''}
              </option>
            ))}
          </Select>
        </FormField>
      )}

      <FormField label="Phone *" error={fieldErrors.phone}>
        <Input required maxLength={20} placeholder="96171123456" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </FormField>

      {!isGeneral && (
        <FormField label="Template (optional)" isGroup>
          <TemplateSelect value={template} disabled={isPreparing} onChange={handleTemplateChange} />
          {isPreparing && <span className="mt-1 block text-xs text-muted">Filling template details from server...</span>}
        </FormField>
      )}

      <FormField label="Message *" error={fieldErrors.body}>
        <Textarea required rows={4} placeholder="Write your WhatsApp message..." value={body} onChange={(event) => setBody(event.target.value)} />
      </FormField>

      {isWhatsAppOpened && (
        <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
          WhatsApp opened! Once you press send in WhatsApp, click “Confirm &amp; Save Log” below to record it.
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="success" disabled={!canOpen || isPreparing} onClick={handleOpenWhatsApp}>
          <ExternalLink size={15} /> Open WhatsApp
        </Button>
        <Button type="submit" disabled={isLogging || isPreparing}>
          {isLogging ? 'Saving...' : 'Confirm & Save Log'}
        </Button>
      </div>
    </form>
  )
}
