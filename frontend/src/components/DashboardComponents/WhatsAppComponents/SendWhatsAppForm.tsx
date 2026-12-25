import { useState, type FormEvent } from 'react'
import { ExternalLink } from 'lucide-react'
import type { Client } from '../../../clients/clientApi'
import type { MessageTemplate } from '../../../clients/messageTemplateApi'
import {
  useGetFilledTemplateQuery,
  useGetMessageLeadsInfiniteQuery,
  useLogWhatsAppMessageMutation,
  usePrepareWhatsAppMessageMutation,
  type MessageLead,
} from '../../../clients/whatsappMessageApi'
import { buildWhatsAppUrl } from '../../../helpers/whatsapp'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Textarea from '../../common/Textarea'
import ClientSelect from '../ClientsComponents/ClientSelect'
import MessageLeadSelect from './MessageLeadSelect'
import TemplateSelect from './TemplateSelect'

export interface SendWhatsAppFormProps {
  /** Without a client, the form asks for one. */
  client?: Client | null
  /** Set when the message is sent from a lead or deal (a deal has a lead too). Without it, the form asks what the message is about. */
  leadId?: number | null
  onClose: () => void
}

/**
 * Two steps: "Open WhatsApp" opens the chat with the text already written, and the admin presses send there. Then
 * "Confirm & Save Log" records that it was sent.
 *
 * The text is not copied into the state: it is what the backend filled for the chosen client, lead and template, until the
 * admin edits it. So another choice always brings its own text, never the previous client's.
 */
export default function SendWhatsAppForm({ client: fixedClient = null, leadId: fixedLeadId = null, onClose }: SendWhatsAppFormProps) {
  const [client, setClient] = useState<Client | null>(fixedClient)
  // undefined = nothing chosen yet, so the newest one is used. null = General.
  const [chosenLead, setChosenLead] = useState<MessageLead | null>()
  const [chosenTemplate, setChosenTemplate] = useState<MessageTemplate | null>(null)
  // null = not edited by the admin.
  const [editedPhone, setEditedPhone] = useState<string | null>(null)
  const [editedBody, setEditedBody] = useState<string | null>(null)
  const [isWhatsAppOpened, setIsWhatsAppOpened] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const idempotencyKey = useIdempotencyKey()
  const [prepareMessage, { isLoading: isOpening }] = usePrepareWhatsAppMessageMutation()
  const [logMessage, { isLoading: isSaving }] = useLogWhatsAppMessageMutation()

  const asksForLead = fixedLeadId === null && client !== null
  const leads = useGetMessageLeadsInfiniteQuery({ client_id: client?.client_id ?? 0, search: '' }, { skip: !asksForLead })
  const isLoadingLeads = asksForLead && leads.currentData === undefined && leads.error === undefined
  const lead = chosenLead === undefined ? (leads.currentData?.pages[0]?.data[0] ?? null) : chosenLead
  const leadId = fixedLeadId ?? lead?.lead_id ?? null

  // A new client has no lead yet, so General still offers the welcome. The other templates are about a service.
  const isGeneral = client !== null && !isLoadingLeads && leadId === null
  const template = isGeneral && chosenTemplate?.system_key !== 'welcome' ? null : chosenTemplate

  const filled = useGetFilledTemplateQuery(
    { client_id: client?.client_id ?? 0, lead_id: leadId, message_template_id: template?.message_template_id ?? 0 },
    { skip: !client || !template || isLoadingLeads },
  )
  const isFilling = template !== null && client !== null && (isLoadingLeads || filled.isFetching)

  const phone = editedPhone ?? client?.phone ?? ''
  const body = editedBody ?? (template && !isFilling ? (filled.currentData?.body ?? '') : '')
  const shownError = errorMessage ?? (filled.error && template ? getErrorMessage(filled.error) : null) ?? (leads.error && asksForLead ? getErrorMessage(leads.error) : null)

  /** The message is now another one, so what was said about the previous one no longer counts. */
  const startAgain = () => {
    setErrorMessage(null)
    setFieldErrors({})
    setIsWhatsAppOpened(false)
  }

  const handleClientChange = (chosen: Client | null) => {
    startAgain()
    // The first choice keeps what was already written. After that, the text may be about the previous client.
    if (client) {
      setEditedBody(null)
    }
    setClient(chosen)
    setChosenLead(undefined)
    setEditedPhone(null)
  }

  const handleLeadChange = (chosen: MessageLead | null) => {
    startAgain()
    // A template is filled again for the new lead. A text the admin wrote alone stays.
    if (template) {
      setEditedBody(null)
    }
    setChosenLead(chosen)
  }

  const handleTemplateChange = (chosen: MessageTemplate | null) => {
    startAgain()
    setEditedBody(null)
    setChosenTemplate(chosen)
  }

  const handleOpenWhatsApp = async () => {
    startAgain()
    if (!client) {
      setErrorMessage('Please select a client.')
      return
    }

    try {
      const { data } = await prepareMessage({ client_id: client.client_id, lead_id: leadId, message_template_id: template?.message_template_id ?? null, body }).unwrap()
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
        idempotency_key: idempotencyKey,
        client_id: client.client_id,
        lead_id: leadId,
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
      <FormError message={shownError} />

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

      {asksForLead && (
        <FormField label="Regarding (Lead / Deal)" error={fieldErrors.lead_id} isGroup>
          <MessageLeadSelect clientId={client.client_id} value={lead} isLoading={isLoadingLeads} onChange={handleLeadChange} />
        </FormField>
      )}

      <FormField label="Phone *" error={fieldErrors.phone}>
        <Input required maxLength={20} placeholder="96171123456" value={phone} onChange={(event) => setEditedPhone(event.target.value)} />
      </FormField>

      <FormField label="Template (optional)" isGroup>
        <TemplateSelect value={template} onlyWelcome={isGeneral} disabled={isLoadingLeads} onChange={handleTemplateChange} />
        {isGeneral && <span className="mt-1 block text-xs text-muted">Without a lead or deal, only the welcome template can be used.</span>}
      </FormField>

      <FormField label="Message *" error={fieldErrors.body}>
        <Textarea required maxLength={4000} rows={4} placeholder={isFilling ? 'Filling the template...' : 'Write your WhatsApp message...'} disabled={isFilling} value={body} onChange={(event) => setEditedBody(event.target.value)} />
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
        <Button variant="success" disabled={!/\d/.test(phone) || body.trim() === '' || isFilling || isOpening} onClick={handleOpenWhatsApp}>
          <ExternalLink size={15} /> Open WhatsApp
        </Button>
        <Button type="submit" disabled={isSaving || isFilling}>
          {isSaving ? 'Saving...' : 'Confirm & Save Log'}
        </Button>
      </div>
    </form>
  )
}
