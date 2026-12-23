import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  useCheckDueNotificationsMutation,
  useGetAdminNotificationsQuery,
  useMarkAllNotificationsAsReadMutation,
  useMarkNotificationAsReadMutation,
  type AdminNotification,
  type NotificationType,
} from '../../../clients/adminNotificationApi'
import { useGetClientsQuery } from '../../../clients/clientApi'
import type { MessagePurpose } from '../../../clients/messageTemplateApi'
import {
  useCreateReminderMutation,
  useDeleteReminderMutation,
  useGetRemindersQuery,
  useMarkReminderDoneMutation,
  useUpdateReminderMutation,
  type Reminder,
} from '../../../clients/reminderApi'
import ConfirmModal from '../../../components/common/ConfirmModal'
import SendWhatsAppModal from '../../../components/whatsapp/SendWhatsAppModal'
import { getErrorMessage, getValidationErrors } from '../../../store'

type PageTab = 'reminders' | 'notifications'
type ReminderFilter = 'all' | 'pending' | 'done'

const NOTIFICATION_LABELS: Record<NotificationType, { label: string; badge: string }> = {
  follow_up: { label: 'Follow-Up', badge: 'bg-blue-500/15 text-blue-700' },
  reminder: { label: 'Reminder', badge: 'bg-amber-100 text-amber-700' },
  deal_expiry: { label: 'Deal Expiry', badge: 'bg-red-100 text-red-700' },
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15'
const labelClass = 'text-sm font-medium text-slate-800'

function toDateTimeLocal(isoString?: string | null): string {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString.slice(0, 16)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function RemindersPage() {
  const [activeTab, setActiveTab] = useState<PageTab>('reminders')
  const [reminderFilter, setReminderFilter] = useState<ReminderFilter>('all')
  const [search, setSearch] = useState('')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDeleteReminder, setConfirmDeleteReminder] =
    useState<Reminder | null>(null)
  const [whatsappNotif, setWhatsappNotif] =
    useState<AdminNotification | null>(null)
  const [nowMs] = useState(() => Date.now())

  // Modal state for create / edit reminder
  const [modalOpen, setModalOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null)
  const [form, setForm] = useState({
    client_id: 0,
    title: '',
    remind_at: '',
    note: '',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Queries
  const {
    data: remindersRes,
    isLoading: isLoadingReminders,
    isError: isRemindersError,
    error: remindersError,
  } = useGetRemindersQuery()
  const {
    data: notificationsRes,
    isLoading: isLoadingNotifications,
    isError: isNotificationsError,
    error: notificationsError,
  } = useGetAdminNotificationsQuery(undefined, { pollingInterval: 30000 })
  const { data: clientsRes } = useGetClientsQuery()

  // Mutations
  const [createReminder, { isLoading: isCreating }] = useCreateReminderMutation()
  const [updateReminder, { isLoading: isUpdating }] = useUpdateReminderMutation()
  const [markReminderDone] = useMarkReminderDoneMutation()
  const [deleteReminder, { isLoading: isDeleting }] = useDeleteReminderMutation()
  const [checkDue, { isLoading: isChecking }] = useCheckDueNotificationsMutation()
  const [markAsRead] = useMarkNotificationAsReadMutation()
  const [markAllAsRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsAsReadMutation()

  const reminders = useMemo(() => remindersRes?.data ?? [], [remindersRes])
  const notifications = useMemo(() => notificationsRes?.data ?? [], [notificationsRes])
  const clients = useMemo(() => clientsRes?.data ?? [], [clientsRes])

  const stats = useMemo(() => {
    const pending = reminders.filter((r) => !r.done_at)
    const overdue = pending.filter((r) => new Date(r.remind_at).getTime() < nowMs)
    const done = reminders.filter((r) => Boolean(r.done_at))
    const unreadNotifs = notifications.filter((n) => !n.read_at)
    return {
      pendingCount: pending.length,
      overdueCount: overdue.length,
      doneCount: done.length,
      unreadCount: unreadNotifs.length,
    }
  }, [reminders, notifications, nowMs])

  const filteredReminders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return reminders.filter((r) => {
      if (reminderFilter === 'pending' && r.done_at) return false
      if (reminderFilter === 'done' && !r.done_at) return false
      if (!q) return true
      const clientName = r.client?.full_name?.toLowerCase() ?? ''
      return (
        r.title.toLowerCase().includes(q) ||
        (r.note ?? '').toLowerCase().includes(q) ||
        clientName.includes(q)
      )
    })
  }, [reminders, reminderFilter, search])

  const filteredNotifications = useMemo(() => {
    return onlyUnread ? notifications.filter((n) => !n.read_at) : notifications
  }, [notifications, onlyUnread])

  const openCreateModal = () => {
    setEditingReminder(null)
    setForm({
      client_id: clients[0]?.client_id ?? 0,
      title: '',
      remind_at: '',
      note: '',
    })
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEditModal = (reminder: Reminder) => {
    setEditingReminder(reminder)
    setForm({
      client_id: reminder.client_id,
      title: reminder.title,
      remind_at: toDateTimeLocal(reminder.remind_at),
      note: reminder.note ?? '',
    })
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const handleSaveReminder = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    try {
      if (editingReminder) {
        await updateReminder({
          reminder_id: editingReminder.reminder_id,
          title: form.title.trim(),
          remind_at: form.remind_at,
          note: form.note.trim() || null,
        }).unwrap()
      } else {
        if (!form.client_id) {
          setFormError('Please select a client.')
          return
        }
        await createReminder({
          client_id: Number(form.client_id),
          title: form.title.trim(),
          remind_at: form.remind_at,
          note: form.note.trim() || null,
        }).unwrap()
      }
      setModalOpen(false)
    } catch (err) {
      setFieldErrors(getValidationErrors(err))
      setFormError(getErrorMessage(err))
    }
  }

  const handleMarkDone = async (reminder: Reminder) => {
    setActionError(null)
    try {
      await markReminderDone(reminder.reminder_id).unwrap()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteReminder) return
    setActionError(null)
    try {
      await deleteReminder(confirmDeleteReminder.reminder_id).unwrap()
      setConfirmDeleteReminder(null)
    } catch (err) {
      setActionError(getErrorMessage(err))
      setConfirmDeleteReminder(null)
    }
  }

  const handleMarkRead = async (notificationId: number) => {
    setActionError(null)
    try {
      await markAsRead(notificationId).unwrap()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const handleCheckDue = async () => {
    setActionError(null)
    try {
      await checkDue().unwrap()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const handleMarkAllRead = async () => {
    setActionError(null)
    try {
      await markAllAsRead().unwrap()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-slate-900">
            Reminders &amp; Notifications
          </h1>
          <p className="text-sm text-slate-500">
            Track client reminders and daily admin notifications.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer transition-colors whitespace-nowrap"
          onClick={openCreateModal}
        >
          <Plus size={16} />
          <span>New Reminder</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pending Reminders
          </span>
          <span className="text-2xl font-bold text-slate-900">{stats.pendingCount}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Overdue
          </span>
          <span className="text-2xl font-bold text-red-500">{stats.overdueCount}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Unread Notifications
          </span>
          <span className="text-2xl font-bold text-blue-500">{stats.unreadCount}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Completed
          </span>
          <span className="text-2xl font-bold text-slate-900">{stats.doneCount}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'reminders'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab('reminders')}
          >
            <Clock size={15} />
            <span>Reminders</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'reminders'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {reminders.length}
            </span>
          </button>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'notifications'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => {
              setActiveTab('notifications')
              void handleCheckDue()
            }}
          >
            <Bell size={15} />
            <span>Notifications</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'notifications'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {stats.unreadCount} unread
            </span>
          </button>
        </div>

        {activeTab === 'notifications' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer disabled:opacity-55 transition-colors"
              disabled={isChecking}
              onClick={handleCheckDue}
            >
              <RefreshCw size={15} className={isChecking ? 'animate-spin' : ''} />
              <span>{isChecking ? 'Checking...' : 'Check Due'}</span>
            </button>
            {stats.unreadCount > 0 && (
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer disabled:opacity-55 transition-colors"
                disabled={isMarkingAll}
                onClick={handleMarkAllRead}
              >
                <CheckCheck size={15} />
                <span>{isMarkingAll ? 'Marking...' : 'Mark All as Read'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
          {actionError}
        </div>
      )}

      {activeTab === 'reminders' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              className="min-w-[240px] max-w-[380px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
              placeholder="Search reminders by title, note, or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
              value={reminderFilter}
              onChange={(e) =>
                setReminderFilter(e.target.value as ReminderFilter)
              }
            >
              <option value="all">All Reminders</option>
              <option value="pending">Pending Only</option>
              <option value="done">Completed Only</option>
            </select>
          </div>

          {isLoadingReminders && (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              Loading reminders...
            </div>
          )}
          {isRemindersError && (
            <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
              {getErrorMessage(remindersError)}
            </div>
          )}

          {!isLoadingReminders && !isRemindersError && (
            <div className="flex flex-col gap-3">
              {filteredReminders.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
                  No reminders match your filter.
                </div>
              ) : (
                filteredReminders.map((r) => {
                  const isDone = Boolean(r.done_at)
                  const isOverdue =
                    !isDone && new Date(r.remind_at).getTime() < nowMs
                  return (
                    <div
                      key={r.reminder_id}
                      className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 px-4.5 py-4 ${
                        isDone
                          ? 'bg-slate-50 opacity-70'
                          : isOverdue
                            ? 'border-l-4 border-l-red-500 bg-white'
                            : 'bg-white'
                      }`}
                    >
                      <div className="flex min-w-[220px] flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <strong className="text-sm text-slate-900">{r.title}</strong>
                          {isDone ? (
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                              Done
                            </span>
                          ) : isOverdue ? (
                            <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              Overdue
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              Pending
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>
                            Client:{' '}
                            <Link
                              to={`/clients/${r.client_id}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              {r.client?.full_name ?? `Client #${r.client_id}`}
                            </Link>
                          </span>
                          <span>• Remind at: {formatDateTime(r.remind_at)}</span>
                          {r.done_at && (
                            <span>• Done: {formatDateTime(r.done_at)}</span>
                          )}
                        </div>
                        {r.note && <p className="text-sm text-slate-500">{r.note}</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!isDone && (
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 cursor-pointer transition-colors"
                            onClick={() => handleMarkDone(r)}
                          >
                            <Check size={13} />
                            <span>Mark Done</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                          onClick={() => openEditModal(r)}
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                          onClick={() => setConfirmDeleteReminder(r)}
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyUnread}
                onChange={(e) => setOnlyUnread(e.target.checked)}
              />
              Show Unread Only
            </label>
          </div>

          {isLoadingNotifications && (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              Loading notifications...
            </div>
          )}
          {isNotificationsError && (
            <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
              {getErrorMessage(notificationsError)}
            </div>
          )}

          {!isLoadingNotifications && !isNotificationsError && (
            <div className="flex flex-col gap-3">
              {filteredNotifications.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
                  {onlyUnread
                    ? 'You are all caught up! No unread notifications.'
                    : 'No notifications yet.'}
                </div>
              ) : (
                filteredNotifications.map((n) => {
                  const typeMeta = NOTIFICATION_LABELS[n.type] ?? {
                    label: n.type,
                    badge: 'bg-blue-500/15 text-blue-700',
                  }
                  const isUnread = !n.read_at
                  return (
                    <div
                      key={n.admin_notification_id}
                      className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 px-4.5 py-4 ${
                        isUnread
                          ? 'border-l-4 border-l-blue-500 bg-blue-50/40'
                          : 'bg-slate-50 opacity-70'
                      }`}
                    >
                      <div className="flex min-w-[220px] flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badge}`}
                          >
                            {typeMeta.label}
                          </span>
                          {isUnread ? (
                            <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                              Unread
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              Read
                            </span>
                          )}
                          <span>Due: {n.due_on ? n.due_on.slice(0, 10) : '—'}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {n.message}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>
                            Client:{' '}
                            <Link
                              to={`/clients/${n.client_id}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              {n.client?.full_name ?? `Client #${n.client_id}`}
                            </Link>
                          </span>
                          {n.read_at && (
                            <span>• Read at: {formatDateTime(n.read_at)}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {n.client && (
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 cursor-pointer transition-colors"
                            onClick={() => setWhatsappNotif(n)}
                          >
                            <MessageCircle size={13} />
                            <span>Send WhatsApp</span>
                          </button>
                        )}
                        {isUnread && (
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 cursor-pointer transition-colors"
                            onClick={() => handleMarkRead(n.admin_notification_id)}
                          >
                            <Check size={13} />
                            <span>Mark as Read</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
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
                {editingReminder ? 'Edit Reminder' : 'New Reminder'}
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

            <form onSubmit={handleSaveReminder} className="flex flex-col gap-4">
              {!editingReminder && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rem-client" className={labelClass}>
                    Client *
                  </label>
                  <select
                    id="rem-client"
                    className={inputClass}
                    required
                    value={form.client_id}
                    onChange={(e) =>
                      setForm({ ...form, client_id: Number(e.target.value) })
                    }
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
                    <span className="text-xs text-red-500">
                      {fieldErrors.client_id}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rem-title" className={labelClass}>
                  Title *
                </label>
                <input
                  id="rem-title"
                  className={inputClass}
                  required
                  placeholder="Call client for service follow-up"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                {fieldErrors.title && (
                  <span className="text-xs text-red-500">{fieldErrors.title}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rem-date" className={labelClass}>
                  Remind At *
                </label>
                <input
                  id="rem-date"
                  className={inputClass}
                  type="datetime-local"
                  required
                  value={form.remind_at}
                  onChange={(e) => setForm({ ...form, remind_at: e.target.value })}
                />
                {fieldErrors.remind_at && (
                  <span className="text-xs text-red-500">{fieldErrors.remind_at}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rem-note" className={labelClass}>
                  Note
                </label>
                <textarea
                  id="rem-note"
                  className={`${inputClass} resize-y`}
                  rows={3}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </div>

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
                  {isCreating || isUpdating ? 'Saving...' : 'Save Reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(confirmDeleteReminder)}
        title="Delete Reminder"
        message={
          confirmDeleteReminder
            ? `Are you sure you want to delete reminder "${confirmDeleteReminder.title}"?`
            : ''
        }
        confirmLabel="Delete Reminder"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDeleteReminder(null)}
      />

      <SendWhatsAppModal
        isOpen={Boolean(whatsappNotif)}
        onClose={() => setWhatsappNotif(null)}
        fixedClient={whatsappNotif?.client ?? null}
        dealId={whatsappNotif?.deal_id ?? null}
        initialPurpose={
          (whatsappNotif?.type === 'follow_up'
            ? 'follow_up'
            : 'reminder') as MessagePurpose
        }
      />
    </div>
  )
}
