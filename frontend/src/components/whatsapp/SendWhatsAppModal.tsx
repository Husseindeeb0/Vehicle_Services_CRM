import { ExternalLink, MessageCircle, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useGetClientsQuery, type Client } from '../../clients/clientApi'
import {
  useGetMessageTemplatesQuery,
  type MessagePurpose,
} from '../../clients/messageTemplateApi'
import {
  useLogWhatsAppMessageMutation,
  usePrepareWhatsAppMessageMutation,
} from '../../clients/whatsappMessageApi'
import { getErrorMessage, getValidationErrors } from '../../store'

interface SendWhatsAppModalProps {
  isOpen: boolean
  onClose: () => void
  fixedClient?: Client | null
  initialPurpose?: MessagePurpose
  leadId?: number | null
  dealId?: number | null
  onLogged?: () => void
}

const PURPOSE_LABELS: Record<MessagePurpose, string> = {
  welcome: 'Welcome',
  follow_up: 'Follow-Up',
  reminder: 'Reminder',
}

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15'
const labelClass = 'text-sm font-medium text-slate-800'

function SendWhatsAppModalInner({
  onClose,
  fixedClient = null,
  initialPurpose = 'follow_up',
  leadId = null,
  dealId = null,
  onLogged,
}: Omit<SendWhatsAppModalProps, 'isOpen'>) {
  const { data: clientsRes } = useGetClientsQuery(undefined, {
    skip: Boolean(fixedClient),
  })
  const [purpose, setPurpose] = useState<MessagePurpose>(initialPurpose)
  const { data: templatesRes } = useGetMessageTemplatesQuery({ purpose })
  const [prepareMessage, { isLoading: isPreparing }] =
    usePrepareWhatsAppMessageMutation()
  const [logMessage, { isLoading: isLogging }] = useLogWhatsAppMessageMutation()

  const clients = useMemo(() => clientsRes?.data ?? [], [clientsRes])
  const activeTemplates = useMemo(
    () => (templatesRes?.data ?? []).filter((t) => t.is_active),
    [templatesRes]
  )

  const [selectedClientId, setSelectedClientId] = useState<number>(
    fixedClient?.client_id ?? 0
  )
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [resolvedLeadId, setResolvedLeadId] = useState<number | null>(leadId)
  const [phoneInput, setPhoneInput] = useState<string | null>(
    fixedClient ? fixedClient.phone : null
  )
  const [body, setBody] = useState('')
  const [openedWa, setOpenedWa] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const activeClient: Client | null = useMemo(() => {
    if (fixedClient) return fixedClient
    if (selectedClientId > 0) {
      return clients.find((c) => c.client_id === selectedClientId) ?? null
    }
    return clients[0] ?? null
  }, [fixedClient, clients, selectedClientId])

  const effectiveClientId = activeClient?.client_id ?? 0
  const phone = phoneInput ?? activeClient?.phone ?? ''
  const cleanDigits = phone.replace(/\D/g, '')

  const loadPreparedBody = async (clientId: number, templateIdStr: string) => {
    if (!clientId || !templateIdStr) return
    setErrorMsg(null)
    try {
      const res = await prepareMessage({
        client_id: clientId,
        message_template_id: Number(templateIdStr),
        lead_id: leadId ?? undefined,
        deal_id: dealId ?? undefined,
      }).unwrap()
      setBody(res.data.body)
      setPhoneInput(res.data.phone)
      if (res.data.lead_id !== null) {
        setResolvedLeadId(res.data.lead_id)
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err))
    }
  }

  const handleClientChange = (clientId: number) => {
    setSelectedClientId(clientId)
    const found = clients.find((c) => c.client_id === clientId) ?? null
    if (found) {
      setPhoneInput(found.phone)
      if (selectedTemplateId) {
        void loadPreparedBody(found.client_id, selectedTemplateId)
      }
    }
  }

  const handleTemplateSelect = (templateIdStr: string) => {
    setSelectedTemplateId(templateIdStr)
    if (!templateIdStr) return
    if (effectiveClientId > 0) {
      void loadPreparedBody(effectiveClientId, templateIdStr)
    }
  }

  const handlePurposeChange = (nextPurpose: MessagePurpose) => {
    setPurpose(nextPurpose)
    setSelectedTemplateId('')
  }

  const handleOpenWhatsApp = async () => {
    if (!cleanDigits || !body.trim()) {
      setErrorMsg(
        'Please enter a valid phone number and message text before opening WhatsApp.'
      )
      return
    }
    setErrorMsg(null)

    let textToSend = body
    if (effectiveClientId > 0) {
      try {
        const res = await prepareMessage({
          client_id: effectiveClientId,
          message_template_id: selectedTemplateId
            ? Number(selectedTemplateId)
            : null,
          lead_id: resolvedLeadId ?? undefined,
          deal_id: dealId ?? undefined,
          body,
        }).unwrap()
        textToSend = res.data.body
        setBody(textToSend)
      } catch (err) {
        setErrorMsg(getErrorMessage(err))
        return
      }
    }

    setOpenedWa(true)
    window.open(buildWhatsAppUrl(phone, textToSend), '_blank', 'noopener,noreferrer')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setFieldErrors({})

    if (!activeClient) {
      setErrorMsg('Please select a client.')
      return
    }

    try {
      await logMessage({
        client_id: activeClient.client_id,
        lead_id: resolvedLeadId ?? null,
        message_template_id: selectedTemplateId ? Number(selectedTemplateId) : null,
        purpose,
        phone: phone.trim(),
        body: body.trim(),
      }).unwrap()
      onLogged?.()
      onClose()
    } catch (err) {
      setFieldErrors(getValidationErrors(err))
      setErrorMsg(getErrorMessage(err))
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
            <MessageCircle size={18} className="text-green-600" />
            <span>Send WhatsApp Message</span>
          </h2>
          <button
            type="button"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
            {errorMsg}
          </div>
        )}

        {purpose === 'welcome' && activeClient?.welcome_sent_at && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-100 px-3.5 py-2.5 text-sm text-amber-800">
            A welcome message was already sent to {activeClient.full_name} on{' '}
            {activeClient.welcome_sent_at.slice(0, 10)}.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!fixedClient ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="wa-client" className={labelClass}>
                Client *
              </label>
              <select
                id="wa-client"
                className={inputClass}
                value={effectiveClientId}
                onChange={(e) => handleClientChange(Number(e.target.value))}
                required
              >
                <option value={0} disabled>
                  Select a client...
                </option>
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>
                    {c.full_name} ({c.phone})
                  </option>
                ))}
              </select>
              {fieldErrors.client_id && (
                <span className="text-xs text-red-500">{fieldErrors.client_id}</span>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Client
              </span>
              <span className="text-sm font-medium text-slate-900">
                {fixedClient.full_name}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="wa-purpose" className={labelClass}>
                Purpose *
              </label>
              <select
                id="wa-purpose"
                className={inputClass}
                value={purpose}
                onChange={(e) =>
                  handlePurposeChange(e.target.value as MessagePurpose)
                }
              >
                {(Object.keys(PURPOSE_LABELS) as MessagePurpose[]).map((key) => (
                  <option key={key} value={key}>
                    {PURPOSE_LABELS[key]}
                  </option>
                ))}
              </select>
              {fieldErrors.purpose && (
                <span className="text-xs text-red-500">{fieldErrors.purpose}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="wa-phone" className={labelClass}>
                Phone *
              </label>
              <input
                id="wa-phone"
                className={inputClass}
                required
                value={phone}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="96171123456"
              />
              {fieldErrors.phone && (
                <span className="text-xs text-red-500">{fieldErrors.phone}</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="wa-template" className={labelClass}>
              Template (optional)
            </label>
            <select
              id="wa-template"
              className={inputClass}
              value={selectedTemplateId}
              onChange={(e) => handleTemplateSelect(e.target.value)}
              disabled={isPreparing}
            >
              <option value="">Write custom message...</option>
              {activeTemplates.map((t) => (
                <option key={t.message_template_id} value={t.message_template_id}>
                  {t.name}
                </option>
              ))}
            </select>
            {isPreparing ? (
              <span className="text-xs text-slate-500">
                Filling template details from server...
              </span>
            ) : (
              activeTemplates.length === 0 && (
                <span className="text-xs text-slate-500">
                  No active {PURPOSE_LABELS[purpose].toLowerCase()} templates yet.
                </span>
              )
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="wa-body" className={labelClass}>
              Message *
            </label>
            <textarea
              id="wa-body"
              rows={4}
              required
              className={`${inputClass} resize-y`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your WhatsApp message..."
            />
            {fieldErrors.body && (
              <span className="text-xs text-red-500">{fieldErrors.body}</span>
            )}
          </div>

          {openedWa && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
              WhatsApp opened! Once you press send in WhatsApp, click &ldquo;Confirm
              &amp; Save Log&rdquo; below to record it.
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              onClick={handleOpenWhatsApp}
              disabled={!cleanDigits || !body.trim() || isPreparing}
            >
              <ExternalLink size={15} />
              <span>Open WhatsApp</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              disabled={isLogging || isPreparing}
            >
              {isLogging ? 'Saving...' : 'Confirm & Save Log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function SendWhatsAppModal({
  isOpen,
  ...props
}: SendWhatsAppModalProps) {
  if (!isOpen) return null
  return (
    <SendWhatsAppModalInner
      key={`${props.fixedClient?.client_id ?? 'any'}-${props.initialPurpose ?? 'follow_up'}-${props.leadId ?? 'none'}-${props.dealId ?? 'none'}`}
      {...props}
    />
  )
}
