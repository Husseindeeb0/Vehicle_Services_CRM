import {
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useGetClientsQuery } from '../../../clients/clientApi'
import {
  useCreateMessageTemplateMutation,
  useDeleteMessageTemplateMutation,
  useGetMessageTemplatesQuery,
  useUpdateMessageTemplateMutation,
  type MessagePurpose,
  type MessageTemplate,
} from '../../../clients/messageTemplateApi'
import {
  useGetWhatsAppMessagesQuery,
  useUndoWhatsAppMessageMutation,
  type WhatsAppMessage,
} from '../../../clients/whatsappMessageApi'
import ConfirmModal from '../../../components/common/ConfirmModal'
import SendWhatsAppModal from '../../../components/whatsapp/SendWhatsAppModal'
import { getErrorMessage, getValidationErrors } from '../../../store'

type WhatsAppTab = 'templates' | 'messages'
type PurposeFilter = 'all' | MessagePurpose

const PURPOSE_META: Record<MessagePurpose, { label: string; badge: string }> = {
  welcome: { label: 'Welcome', badge: 'bg-green-100 text-green-700' },
  follow_up: { label: 'Follow-Up', badge: 'bg-blue-500/15 text-blue-700' },
  reminder: { label: 'Reminder', badge: 'bg-amber-100 text-amber-700' },
}

const PLACEHOLDERS = [
  '{client_name}',
  '{plate_number}',
  '{service}',
  '{expires_at}',
]

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15'
const labelClass = 'text-sm font-medium text-slate-800'

function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function MessageTemplatesPage() {
  const [activeTab, setActiveTab] = useState<WhatsAppTab>('templates')
  const [purposeFilter, setPurposeFilter] = useState<PurposeFilter>('all')
  const [search, setSearch] = useState('')
  const [selectedClientFilter, setSelectedClientFilter] = useState<number>(0)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDeleteTemplate, setConfirmDeleteTemplate] =
    useState<MessageTemplate | null>(null)
  const [confirmUndoMessage, setConfirmUndoMessage] =
    useState<WhatsAppMessage | null>(null)

  // Template modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<MessageTemplate | null>(null)
  const [form, setForm] = useState<{
    purpose: MessagePurpose
    name: string
    body: string
    is_active: boolean
  }>({
    purpose: 'welcome',
    name: '',
    body: '',
    is_active: true,
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Send WhatsApp modal state
  const [sendModalOpen, setSendModalOpen] = useState(false)

  // Queries
  const {
    data: templatesRes,
    isLoading: isLoadingTemplates,
    isError: isTemplatesError,
    error: templatesError,
  } = useGetMessageTemplatesQuery()
  const {
    data: messagesRes,
    isLoading: isLoadingMessages,
    isError: isMessagesError,
    error: messagesError,
  } = useGetWhatsAppMessagesQuery(
    selectedClientFilter > 0 ? selectedClientFilter : undefined
  )
  const { data: clientsRes } = useGetClientsQuery()

  // Mutations
  const [createTemplate, { isLoading: isCreating }] =
    useCreateMessageTemplateMutation()
  const [updateTemplate, { isLoading: isUpdating }] =
    useUpdateMessageTemplateMutation()
  const [deleteTemplate, { isLoading: isDeleting }] =
    useDeleteMessageTemplateMutation()
  const [undoWhatsAppMessage, { isLoading: isUndoing }] =
    useUndoWhatsAppMessageMutation()

  const templates = useMemo(() => templatesRes?.data ?? [], [templatesRes])
  const messages = useMemo(() => messagesRes?.data ?? [], [messagesRes])
  const clients = useMemo(() => clientsRes?.data ?? [], [clientsRes])

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return templates.filter((t) => {
      if (purposeFilter !== 'all' && t.purpose !== purposeFilter) return false
      if (!q) return true
      return (
        t.name.toLowerCase().includes(q) || t.body.toLowerCase().includes(q)
      )
    })
  }, [templates, purposeFilter, search])

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase()
    return messages.filter((m) => {
      if (purposeFilter !== 'all' && m.purpose !== purposeFilter) return false
      if (!q) return true
      return (
        m.phone.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        (m.client?.full_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [messages, purposeFilter, search])

  const openCreateModal = () => {
    setEditingTemplate(null)
    setForm({
      purpose: purposeFilter === 'all' ? 'welcome' : purposeFilter,
      name: '',
      body: '',
      is_active: true,
    })
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEditModal = (tmpl: MessageTemplate) => {
    setEditingTemplate(tmpl)
    setForm({
      purpose: tmpl.purpose,
      name: tmpl.name,
      body: tmpl.body,
      is_active: tmpl.is_active,
    })
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const handleSaveTemplate = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    try {
      if (editingTemplate) {
        await updateTemplate({
          message_template_id: editingTemplate.message_template_id,
          purpose: form.purpose,
          name: form.name.trim(),
          body: form.body.trim(),
          is_active: form.is_active,
        }).unwrap()
      } else {
        await createTemplate({
          purpose: form.purpose,
          name: form.name.trim(),
          body: form.body.trim(),
          is_active: form.is_active,
        }).unwrap()
      }
      setModalOpen(false)
    } catch (err) {
      setFieldErrors(getValidationErrors(err))
      setFormError(getErrorMessage(err))
    }
  }

  const handleToggleActive = async (tmpl: MessageTemplate) => {
    setActionError(null)
    try {
      await updateTemplate({
        message_template_id: tmpl.message_template_id,
        is_active: !tmpl.is_active,
      }).unwrap()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteTemplate) return
    setActionError(null)
    try {
      await deleteTemplate(confirmDeleteTemplate.message_template_id).unwrap()
      setConfirmDeleteTemplate(null)
    } catch (err) {
      setActionError(getErrorMessage(err))
      setConfirmDeleteTemplate(null)
    }
  }

  const handleUndoConfirm = async () => {
    if (!confirmUndoMessage) return
    setActionError(null)
    try {
      await undoWhatsAppMessage(confirmUndoMessage.whatsapp_message_id).unwrap()
      setConfirmUndoMessage(null)
    } catch (err) {
      setActionError(getErrorMessage(err))
      setConfirmUndoMessage(null)
    }
  }

  const insertPlaceholder = (token: string) => {
    setForm((prev) => ({
      ...prev,
      body: prev.body ? `${prev.body} ${token}` : token,
    }))
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-slate-900">
            WhatsApp Templates &amp; Messages
          </h1>
          <p className="text-sm text-slate-500">
            Manage welcome, follow-up, and reminder templates and review logged
            WhatsApp messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 cursor-pointer transition-colors whitespace-nowrap"
            onClick={() => setSendModalOpen(true)}
          >
            <Send size={15} />
            <span>Send WhatsApp</span>
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer transition-colors whitespace-nowrap"
            onClick={openCreateModal}
          >
            <Plus size={16} />
            <span>New Template</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Templates
          </span>
          <span className="text-2xl font-bold text-slate-900">{templates.length}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Templates
          </span>
          <span className="text-2xl font-bold text-slate-900">
            {templates.filter((t) => t.is_active).length}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Messages Logged
          </span>
          <span className="text-2xl font-bold text-slate-900">{messages.length}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'templates'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab('templates')}
          >
            <MessageSquare size={15} />
            <span>Message Templates</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'templates'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {templates.length}
            </span>
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'messages'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab('messages')}
          >
            <MessageCircle size={15} />
            <span>Sent Messages Log</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'messages'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {messages.length}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          className="min-w-[240px] max-w-[380px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
          placeholder={
            activeTab === 'templates'
              ? 'Search templates by name or text...'
              : 'Search messages by client, phone, or text...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value as PurposeFilter)}
        >
          <option value="all">All Purposes</option>
          <option value="welcome">Welcome</option>
          <option value="follow_up">Follow-Up</option>
          <option value="reminder">Reminder</option>
        </select>

        {activeTab === 'messages' && (
          <select
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
            value={selectedClientFilter}
            onChange={(e) => setSelectedClientFilter(Number(e.target.value))}
          >
            <option value={0}>All Clients</option>
            {clients.map((c) => (
              <option key={c.client_id} value={c.client_id}>
                {c.full_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
          {actionError}
        </div>
      )}

      {activeTab === 'templates' && (
        <>
          {isLoadingTemplates && (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              Loading templates...
            </div>
          )}
          {isTemplatesError && (
            <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
              {getErrorMessage(templatesError)}
            </div>
          )}

          {!isLoadingTemplates && !isTemplatesError && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Name
                      </th>
                      <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Purpose
                      </th>
                      <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Message Body
                      </th>
                      <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Status
                      </th>
                      <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTemplates.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No templates found. Create one to speed up WhatsApp messages.
                        </td>
                      </tr>
                    ) : (
                      filteredTemplates.map((tmpl) => {
                        const meta = PURPOSE_META[tmpl.purpose] ?? {
                          label: tmpl.purpose,
                          badge: 'bg-blue-500/15 text-blue-700',
                        }
                        return (
                          <tr
                            key={tmpl.message_template_id}
                            className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                          >
                            <td className="px-4 py-3.5 align-middle">
                              <strong>{tmpl.name}</strong>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                              >
                                {meta.label}
                              </span>
                            </td>
                            <td className="max-w-[420px] whitespace-pre-wrap px-4 py-3.5 align-middle text-xs text-slate-800">
                              {tmpl.body}
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  tmpl.is_active
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {tmpl.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                                  onClick={() => handleToggleActive(tmpl)}
                                >
                                  <Power size={13} />
                                  <span>{tmpl.is_active ? 'Disable' : 'Enable'}</span>
                                </button>
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                                  onClick={() => openEditModal(tmpl)}
                                >
                                  <Pencil size={13} />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                                  onClick={() => setConfirmDeleteTemplate(tmpl)}
                                >
                                  <Trash2 size={13} />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'messages' && (
        <>
          {isLoadingMessages && (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              Loading WhatsApp messages...
            </div>
          )}
          {isMessagesError && (
            <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
              {getErrorMessage(messagesError)}
            </div>
          )}

          {!isLoadingMessages && !isMessagesError && (
            <div className="flex flex-col gap-3">
              {filteredMessages.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
                  No WhatsApp messages logged yet.
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const meta = PURPOSE_META[msg.purpose] ?? {
                    label: msg.purpose,
                    badge: 'bg-blue-500/15 text-blue-700',
                  }
                  const waDigits = msg.phone.replace(/\D/g, '')
                  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                    msg.body
                  )}`
                  return (
                    <div
                      key={msg.whatsapp_message_id}
                      className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4.5 py-4"
                    >
                      <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <Link
                            to={`/clients/${msg.client_id}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {msg.client?.full_name ?? `Client #${msg.client_id}`}
                          </Link>
                          <span>• {msg.phone}</span>
                          {msg.template?.name && (
                            <span>• Template: {msg.template.name}</span>
                          )}
                          {msg.created_at && (
                            <span>• {formatDateTime(msg.created_at)}</span>
                          )}
                        </div>
                        <div className="whitespace-pre-wrap rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-900">
                          {msg.body}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors"
                        >
                          <ExternalLink size={13} />
                          <span>Open wa.me</span>
                        </a>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                          onClick={() => setConfirmUndoMessage(msg)}
                        >
                          <RotateCcw size={13} />
                          <span>Undo</span>
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingTemplate ? 'Edit Template' : 'New Message Template'}
              </h2>
              <button
                type="button"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveTemplate} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="tmpl-purpose" className={labelClass}>
                    Purpose *
                  </label>
                  <select
                    id="tmpl-purpose"
                    className={inputClass}
                    value={form.purpose}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        purpose: e.target.value as MessagePurpose,
                      })
                    }
                  >
                    <option value="welcome">Welcome</option>
                    <option value="follow_up">Follow-Up</option>
                    <option value="reminder">Reminder</option>
                  </select>
                  {fieldErrors.purpose && (
                    <span className="text-xs text-red-500">
                      {fieldErrors.purpose}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="tmpl-name" className={labelClass}>
                    Template Name *
                  </label>
                  <input
                    id="tmpl-name"
                    className={inputClass}
                    required
                    placeholder="Welcome New Client"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  {fieldErrors.name && (
                    <span className="text-xs text-red-500">{fieldErrors.name}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="tmpl-body" className={labelClass}>
                  Message Body *
                </label>
                <textarea
                  id="tmpl-body"
                  className={`${inputClass} resize-y`}
                  rows={4}
                  required
                  placeholder="Hello {client_name}, thank you for choosing AutoCRM..."
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                />
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500">Insert placeholder:</span>
                  {PLACEHOLDERS.map((token) => (
                    <button
                      key={token}
                      type="button"
                      className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-800 hover:border-blue-500 hover:text-blue-600 cursor-pointer transition-colors"
                      onClick={() => insertPlaceholder(token)}
                    >
                      {token}
                    </button>
                  ))}
                </div>
                {fieldErrors.body && (
                  <span className="text-xs text-red-500">{fieldErrors.body}</span>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                />
                Active (available when sending WhatsApp messages)
              </label>

              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 transition-colors"
                  disabled={isCreating || isUpdating}
                >
                  {isCreating || isUpdating ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SendWhatsAppModal
        isOpen={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(confirmDeleteTemplate)}
        title="Delete Template"
        message={
          confirmDeleteTemplate
            ? `Are you sure you want to delete template "${confirmDeleteTemplate.name}"?`
            : ''
        }
        confirmLabel="Delete Template"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDeleteTemplate(null)}
      />

      <ConfirmModal
        isOpen={Boolean(confirmUndoMessage)}
        title="Undo Sent Confirmation"
        message={
          confirmUndoMessage
            ? `Remove this logged ${confirmUndoMessage.purpose} message for "${confirmUndoMessage.client?.full_name ?? `Client #${confirmUndoMessage.client_id}`}"?`
            : ''
        }
        confirmLabel="Undo Confirmation"
        isLoading={isUndoing}
        onConfirm={handleUndoConfirm}
        onCancel={() => setConfirmUndoMessage(null)}
      />
    </div>
  )
}
