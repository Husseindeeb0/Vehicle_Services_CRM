import { useState, type FormEvent } from 'react'
import { ExternalLink } from 'lucide-react'
import type { Client } from '../../../clients/clientApi'
import type { MessagePurpose, MessageTemplate } from '../../../clients/messageTemplateApi'
import { useLogWhatsAppMessageMutation, usePrepareWhatsAppMessageMutation } from '../../../clients/whatsappMessageApi'
import { formatDay } from '../../../helpers/dates'
import { buildWhatsAppUrl } from '../../../helpers/whatsapp'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Textarea from '../../common/Textarea'
import ClientSelect from '../ClientsComponents/ClientSelect'
import PurposeSelect from './PurposeSelect'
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

/**
 * Two steps: "Open WhatsApp" opens the chat with the text already written, and the admin presses send there. Then
 * "Confirm & Save Log" records that it was sent.
 */
export default function SendWhatsAppForm({ client: fixedClient = null, initialPurpose = 'follow_up', leadId = null, dealId = null, onClose }: SendWhatsAppFormProps) {
  const [client, setClient] = useState<Client | null>(fixedClient)
  const [purpose, setPurpose] = useState<MessagePurpose>(initialPurpose)
  const [template, setTemplate] = useState<MessageTemplate | null>(null)
  const [phone, setPhone] = useState(fixedClient?.phone ?? '')
  const [body, setBody] = useState('')
  // With only a deal, the backend answers which lead it belongs to.
  const [resolvedLeadId, setResolvedLeadId] = useState<number | null>(leadId)
  const [isWhatsAppOpened, setIsWhatsAppOpened] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [prepareMessage, { isLoading: isPreparing }] = usePrepareWhatsAppMessageMutation()
  const [logMessage, { isLoading: isLogging }] = useLogWhatsAppMessageMutation()
  const canOpen = /\d/.test(phone) && body.trim() !== ''

  /** The backend writes the client's name, plate, service and date into the template. */
  const fillFromTemplate = async (forClient: Client, chosen: MessageTemplate) => {
    setErrorMessage(null)
    try {
      const { data } = await prepareMessage({
        client_id: forClient.client_id,
        message_template_id: chosen.message_template_id,
        purpose,
        lead_id: leadId ?? undefined,
        deal_id: dealId ?? undefined,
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
    if (chosen && template) {
      void fillFromTemplate(chosen, template)
    }
  }

  const handleTemplateChange = (chosen: MessageTemplate | null) => {
    setTemplate(chosen)
    if (chosen && client) {
      void fillFromTemplate(client, chosen)
    }
  }

  const handlePurposeChange = (chosen: MessagePurpose) => {
    setPurpose(chosen)
    // Every template belongs to one purpose.
    setTemplate(null)
  }

  const handleOpenWhatsApp = async () => {
    setErrorMessage(null)
    if (!client) {
      setErrorMessage('Please select a client.')
      return
    }

    try {
      // Again, because the admin may have typed a placeholder such as {client_name}.
      const { data } = await prepareMessage({
        client_id: client.client_id,
        message_template_id: template?.message_template_id ?? null,
        purpose,
        lead_id: resolvedLeadId ?? undefined,
        deal_id: dealId ?? undefined,
        body,
      }).unwrap()
      setBody(data.body)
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
        lead_id: resolvedLeadId,
        message_template_id: template?.message_template_id ?? null,
        purpose,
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
      {purpose === 'welcome' && client?.welcome_sent_at && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-100 px-3.5 py-2.5 text-sm text-amber-800">
          A welcome message was already sent to {client.full_name} on {formatDay(client.welcome_sent_at)}.
        </p>
      )}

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

      <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
        <FormField label="Purpose *" error={fieldErrors.purpose}>
          <PurposeSelect value={purpose} onChange={handlePurposeChange} />
        </FormField>
        <FormField label="Phone *" error={fieldErrors.phone}>
          <Input required maxLength={20} placeholder="96171123456" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </FormField>
      </div>

      <FormField label="Template (optional)" isGroup>
        <TemplateSelect purpose={purpose} value={template} disabled={isPreparing} onChange={handleTemplateChange} />
        {isPreparing && <span className="mt-1 block text-xs text-muted">Filling template details from server...</span>}
      </FormField>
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
