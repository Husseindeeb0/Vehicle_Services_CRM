import {
  Archive,
  ArrowLeft,
  Car,
  Check,
  Clock,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  useArchiveClientMutation,
  useGetClientQuery,
  useGetClientStatusesQuery,
  useUpdateClientMutation,
  type StoreClientPayload,
  type Vehicle,
} from '../../../clients/clientApi'
import {
  useCreateReminderMutation,
  useDeleteReminderMutation,
  useGetRemindersQuery,
  useMarkReminderDoneMutation,
  useUpdateReminderMutation,
  type Reminder,
} from '../../../clients/reminderApi'
import {
  useCreateVehicleMutation,
  useDeleteVehicleMutation,
  useGetVehiclesQuery,
  useUpdateVehicleMutation,
  type StoreVehiclePayload,
} from '../../../clients/vehicleApi'
import {
  useGetWhatsAppMessagesQuery,
  useUndoWhatsAppMessageMutation,
  type WhatsAppMessage,
} from '../../../clients/whatsappMessageApi'
import ConfirmModal from '../../../components/common/ConfirmModal'
import SendWhatsAppModal from '../../../components/whatsapp/SendWhatsAppModal'
import { getErrorMessage, getValidationErrors } from '../../../store'

type DetailsTab = 'vehicles' | 'reminders' | 'whatsapp'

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

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15'
const labelClass = 'text-sm font-medium text-slate-800'

export default function ClientDetailsPage() {
  const { clientId } = useParams()
  const navigate = useNavigate()
  const numericClientId = Number(clientId)
  const isValidId = Number.isInteger(numericClientId) && numericClientId > 0

  const [activeTab, setActiveTab] = useState<DetailsTab>('vehicles')
  const [actionError, setActionError] = useState<string | null>(null)
  const [nowMs] = useState(() => Date.now())

  // Client edit modal state
  const [editClientOpen, setEditClientOpen] = useState(false)
  const [clientForm, setClientForm] = useState<StoreClientPayload>({
    full_name: '',
    phone: '',
    email: '',
    address: '',
    status_id: 1,
    follow_up_date: '',
    notes: '',
  })
  const [clientFormError, setClientFormError] = useState<string | null>(null)
  const [clientFieldErrors, setClientFieldErrors] = useState<Record<string, string>>({})

  // Vehicle modal state
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [vehicleForm, setVehicleForm] = useState({
    plate_code: '',
    plate_number: '',
    make: '',
    model: '',
    year: '',
    color: '',
    notes: '',
  })
  const [vehicleFormError, setVehicleFormError] = useState<string | null>(null)
  const [vehicleFieldErrors, setVehicleFieldErrors] = useState<Record<string, string>>({})

  // Reminder modal state
  const [reminderModalOpen, setReminderModalOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null)
  const [reminderForm, setReminderForm] = useState({
    title: '',
    remind_at: '',
    note: '',
  })
  const [reminderFormError, setReminderFormError] = useState<string | null>(null)
  const [reminderFieldErrors, setReminderFieldErrors] = useState<Record<string, string>>({})

  // WhatsApp modal state
  const [whatsappOpen, setWhatsappOpen] = useState(false)

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState<
    | { kind: 'archive_client' }
    | { kind: 'delete_vehicle'; vehicle: Vehicle }
    | { kind: 'delete_reminder'; reminder: Reminder }
    | { kind: 'undo_whatsapp'; message: WhatsAppMessage }
    | null
  >(null)

  // Queries
  const {
    data: clientRes,
    isLoading,
    isError,
    error,
  } = useGetClientQuery(numericClientId, { skip: !isValidId })
  const { data: statusesRes, isError: isStatusesError } =
    useGetClientStatusesQuery()

  const { data: vehiclesRes } = useGetVehiclesQuery(numericClientId, { skip: !isValidId })
  const { data: remindersRes } = useGetRemindersQuery(
    { clientId: numericClientId },
    { skip: !isValidId }
  )
  const { data: whatsappRes } = useGetWhatsAppMessagesQuery(numericClientId, {
    skip: !isValidId,
  })

  // Mutations
  const [updateClient, { isLoading: isSavingClient }] = useUpdateClientMutation()
  const [archiveClient, { isLoading: isArchiving }] = useArchiveClientMutation()
  const [createVehicle, { isLoading: isCreatingVehicle }] = useCreateVehicleMutation()
  const [updateVehicle, { isLoading: isUpdatingVehicle }] = useUpdateVehicleMutation()
  const [deleteVehicle, { isLoading: isDeletingVehicle }] = useDeleteVehicleMutation()
  const [createReminder, { isLoading: isCreatingReminder }] = useCreateReminderMutation()
  const [updateReminder, { isLoading: isUpdatingReminder }] = useUpdateReminderMutation()
  const [markReminderDone] = useMarkReminderDoneMutation()
  const [deleteReminder, { isLoading: isDeletingReminder }] = useDeleteReminderMutation()
  const [undoWhatsAppMessage, { isLoading: isUndoingWhatsApp }] =
    useUndoWhatsAppMessageMutation()

  const client = clientRes?.data ?? null
  const clientStatuses = useMemo(() => statusesRes?.data ?? [], [statusesRes])
  const vehicles = useMemo(
    () => vehiclesRes?.data ?? client?.vehicles ?? [],
    [vehiclesRes, client]
  )
  const reminders = useMemo(() => remindersRes?.data ?? [], [remindersRes])
  const messages = useMemo(() => whatsappRes?.data ?? [], [whatsappRes])

  if (!isValidId) {
    return (
      <div className="flex flex-col gap-5">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft size={15} />
          <span>Back to Clients</span>
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
          Invalid client ID.
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
        Loading client details...
      </div>
    )
  }

  if (isError || !client) {
    return (
      <div className="flex flex-col gap-5">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft size={15} />
          <span>Back to Clients</span>
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
          {error ? getErrorMessage(error) : 'Client not found.'}
        </div>
      </div>
    )
  }

  const openEditClientModal = () => {
    setClientForm({
      full_name: client.full_name,
      phone: client.phone,
      email: client.email ?? '',
      address: client.address ?? '',
      status_id: client.status_id,
      follow_up_date: client.follow_up_date ? client.follow_up_date.slice(0, 10) : '',
      notes: client.notes ?? '',
    })
    setClientFormError(null)
    setClientFieldErrors({})
    setEditClientOpen(true)
  }

  const handleSaveClient = async (e: FormEvent) => {
    e.preventDefault()
    setClientFormError(null)
    setClientFieldErrors({})

    try {
      await updateClient({
        client_id: client.client_id,
        full_name: clientForm.full_name.trim(),
        phone: clientForm.phone.trim(),
        email: clientForm.email?.trim() || null,
        address: clientForm.address?.trim() || null,
        status_id: Number(clientForm.status_id),
        follow_up_date: clientForm.follow_up_date || null,
        notes: clientForm.notes?.trim() || null,
      }).unwrap()
      setEditClientOpen(false)
    } catch (err) {
      setClientFieldErrors(getValidationErrors(err))
      setClientFormError(getErrorMessage(err))
    }
  }

  const handleArchiveClient = () => {
    setConfirmState({ kind: 'archive_client' })
  }

  // Vehicles handlers
  const openAddVehicleModal = () => {
    setEditingVehicle(null)
    setVehicleForm({
      plate_code: '',
      plate_number: '',
      make: '',
      model: '',
      year: '',
      color: '',
      notes: '',
    })
    setVehicleFormError(null)
    setVehicleFieldErrors({})
    setVehicleModalOpen(true)
  }

  const openEditVehicleModal = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setVehicleForm({
      plate_code: vehicle.plate_code ?? '',
      plate_number: vehicle.plate_number,
      make: vehicle.make ?? '',
      model: vehicle.model ?? '',
      year: vehicle.year ? String(vehicle.year) : '',
      color: vehicle.color ?? '',
      notes: vehicle.notes ?? '',
    })
    setVehicleFormError(null)
    setVehicleFieldErrors({})
    setVehicleModalOpen(true)
  }

  const handleSaveVehicle = async (e: FormEvent) => {
    e.preventDefault()
    setVehicleFormError(null)
    setVehicleFieldErrors({})

    const payload: StoreVehiclePayload = {
      client_id: client.client_id,
      plate_code: vehicleForm.plate_code.trim() || null,
      plate_number: vehicleForm.plate_number.trim(),
      make: vehicleForm.make.trim() || null,
      model: vehicleForm.model.trim() || null,
      year: vehicleForm.year ? Number(vehicleForm.year) : null,
      color: vehicleForm.color.trim() || null,
      notes: vehicleForm.notes.trim() || null,
    }

    try {
      if (editingVehicle) {
        await updateVehicle({
          vehicle_id: editingVehicle.vehicle_id,
          ...payload,
        }).unwrap()
      } else {
        await createVehicle(payload).unwrap()
      }
      setVehicleModalOpen(false)
    } catch (err) {
      setVehicleFieldErrors(getValidationErrors(err))
      setVehicleFormError(getErrorMessage(err))
    }
  }

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    setConfirmState({ kind: 'delete_vehicle', vehicle })
  }

  // Reminders handlers
  const openAddReminderModal = () => {
    setEditingReminder(null)
    setReminderForm({
      title: '',
      remind_at: '',
      note: '',
    })
    setReminderFormError(null)
    setReminderFieldErrors({})
    setReminderModalOpen(true)
  }

  const openEditReminderModal = (reminder: Reminder) => {
    setEditingReminder(reminder)
    setReminderForm({
      title: reminder.title,
      remind_at: toDateTimeLocal(reminder.remind_at),
      note: reminder.note ?? '',
    })
    setReminderFormError(null)
    setReminderFieldErrors({})
    setReminderModalOpen(true)
  }

  const handleSaveReminder = async (e: FormEvent) => {
    e.preventDefault()
    setReminderFormError(null)
    setReminderFieldErrors({})

    try {
      if (editingReminder) {
        await updateReminder({
          reminder_id: editingReminder.reminder_id,
          title: reminderForm.title.trim(),
          remind_at: reminderForm.remind_at,
          note: reminderForm.note.trim() || null,
        }).unwrap()
      } else {
        await createReminder({
          client_id: client.client_id,
          title: reminderForm.title.trim(),
          remind_at: reminderForm.remind_at,
          note: reminderForm.note.trim() || null,
        }).unwrap()
      }
      setReminderModalOpen(false)
    } catch (err) {
      setReminderFieldErrors(getValidationErrors(err))
      setReminderFormError(getErrorMessage(err))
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

  const handleDeleteReminder = (reminder: Reminder) => {
    setConfirmState({ kind: 'delete_reminder', reminder })
  }

  const handleConfirmAction = async () => {
    if (!confirmState) return
    setActionError(null)
    try {
      if (confirmState.kind === 'archive_client') {
        await archiveClient(client.client_id).unwrap()
        setConfirmState(null)
        navigate('/clients')
      } else if (confirmState.kind === 'delete_vehicle') {
        await deleteVehicle(confirmState.vehicle.vehicle_id).unwrap()
        setConfirmState(null)
      } else if (confirmState.kind === 'delete_reminder') {
        await deleteReminder(confirmState.reminder.reminder_id).unwrap()
        setConfirmState(null)
      } else if (confirmState.kind === 'undo_whatsapp') {
        await undoWhatsAppMessage(confirmState.message.whatsapp_message_id).unwrap()
        setConfirmState(null)
      }
    } catch (err) {
      setActionError(getErrorMessage(err))
      setConfirmState(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link
          to="/clients"
          className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft size={15} />
          <span>Back to Clients</span>
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-slate-900">
              {client.full_name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
                {client.status?.name ?? `Status #${client.status_id}`}
              </span>
              {client.welcome_sent_at && (
                <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 whitespace-nowrap">
                  Welcome sent ({client.welcome_sent_at.slice(0, 10)})
                </span>
              )}
              {client.archived_at && (
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                  Archived
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!client.archived_at && (
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 cursor-pointer transition-colors whitespace-nowrap"
                onClick={() => setWhatsappOpen(true)}
              >
                <MessageCircle size={15} />
                <span>Send WhatsApp</span>
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors whitespace-nowrap"
              onClick={openEditClientModal}
            >
              <Pencil size={15} />
              <span>Edit Client</span>
            </button>
            {!client.archived_at && (
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 cursor-pointer disabled:opacity-55 transition-colors whitespace-nowrap"
                disabled={isArchiving}
                onClick={handleArchiveClient}
              >
                <Archive size={15} />
                <span>{isArchiving ? 'Archiving...' : 'Archive'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Phone
            </span>
            <span className="text-sm font-medium text-slate-900">{client.phone}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Email
            </span>
            <span className="text-sm font-medium text-slate-900">
              {client.email || '—'}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Address
            </span>
            <span className="text-sm font-medium text-slate-900">
              {client.address || '—'}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Follow-up Date
            </span>
            <span className="text-sm font-medium text-slate-900">
              {client.follow_up_date ? client.follow_up_date.slice(0, 10) : '—'}
            </span>
          </div>
        </div>
        {client.notes && (
          <div className="mt-4 flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Notes
            </span>
            <span className="whitespace-pre-wrap text-sm font-medium text-slate-900">
              {client.notes}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'vehicles'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab('vehicles')}
          >
            <Car size={15} />
            <span>Vehicles</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'vehicles'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {vehicles.length}
            </span>
          </button>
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
              activeTab === 'whatsapp'
                ? 'bg-blue-500 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab('whatsapp')}
          >
            <MessageCircle size={15} />
            <span>WhatsApp Messages</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'whatsapp'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-900/10 text-slate-700'
              }`}
            >
              {messages.length}
            </span>
          </button>
        </div>

        {activeTab === 'vehicles' && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer transition-colors whitespace-nowrap"
            onClick={openAddVehicleModal}
          >
            <Plus size={16} />
            <span>Add Vehicle</span>
          </button>
        )}
        {activeTab === 'reminders' && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer transition-colors whitespace-nowrap"
            onClick={openAddReminderModal}
          >
            <Plus size={16} />
            <span>Add Reminder</span>
          </button>
        )}
        {activeTab === 'whatsapp' && !client.archived_at && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 cursor-pointer transition-colors whitespace-nowrap"
            onClick={() => setWhatsappOpen(true)}
          >
            <Plus size={16} />
            <span>Send WhatsApp</span>
          </button>
        )}
      </div>

      {activeTab === 'vehicles' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Plate
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Make &amp; Model
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Year
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Color
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Notes
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No vehicles registered for this client yet.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr
                      key={v.vehicle_id}
                      className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <strong>
                          {[v.plate_code, v.plate_number].filter(Boolean).join(' ')}
                        </strong>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-800">
                        {[v.make, v.model].filter(Boolean).join(' ') || '—'}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-700">
                        {v.year ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-700">
                        {v.color || '—'}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-700">
                        {v.notes || '—'}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                            onClick={() => openEditVehicleModal(v)}
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                            onClick={() => handleDeleteVehicle(v)}
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reminders' && (
        <div className="flex flex-col gap-3">
          {reminders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              No reminders for this client yet.
            </div>
          ) : (
            reminders.map((r) => {
              const isDone = Boolean(r.done_at)
              const isOverdue = !isDone && new Date(r.remind_at).getTime() < nowMs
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
                      <span>Remind at: {formatDateTime(r.remind_at)}</span>
                      {r.done_at && <span>• Done: {formatDateTime(r.done_at)}</span>}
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
                      onClick={() => openEditReminderModal(r)}
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                      onClick={() => handleDeleteReminder(r)}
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

      {activeTab === 'whatsapp' && (
        <div className="flex flex-col gap-3">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
              No WhatsApp messages logged for this client yet.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.whatsapp_message_id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4.5 py-4"
              >
                <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {m.purpose}
                    </span>
                    <span>To: {m.phone}</span>
                    {m.template?.name && <span>• Template: {m.template.name}</span>}
                    {m.created_at && <span>• {formatDateTime(m.created_at)}</span>}
                  </div>
                  <div className="whitespace-pre-wrap rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-900">
                    {m.body}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
                    onClick={() => setConfirmState({ kind: 'undo_whatsapp', message: m })}
                  >
                    <RotateCcw size={13} />
                    <span>Undo</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Edit Client Modal */}
      {editClientOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          onClick={() => setEditClientOpen(false)}
        >
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">Edit Client</h2>
              <button
                type="button"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                onClick={() => setEditClientOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {clientFormError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
                {clientFormError}
              </div>
            )}
            <form onSubmit={handleSaveClient} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Full Name *</label>
                <input
                  required
                  className={inputClass}
                  value={clientForm.full_name}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, full_name: e.target.value })
                  }
                />
                {clientFieldErrors.full_name && (
                  <span className="text-xs text-red-500">
                    {clientFieldErrors.full_name}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Phone *</label>
                  <input
                    required
                    className={inputClass}
                    value={clientForm.phone}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, phone: e.target.value })
                    }
                  />
                  {clientFieldErrors.phone && (
                    <span className="text-xs text-red-500">
                      {clientFieldErrors.phone}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    className={inputClass}
                    value={clientForm.email ?? ''}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, email: e.target.value })
                    }
                  />
                  {clientFieldErrors.email && (
                    <span className="text-xs text-red-500">
                      {clientFieldErrors.email}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Address</label>
                <input
                  className={inputClass}
                  value={clientForm.address ?? ''}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, address: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Status *</label>
                  {clientStatuses.length > 0 ? (
                    <select
                      required
                      className={inputClass}
                      value={clientForm.status_id}
                      onChange={(e) =>
                        setClientForm({
                          ...clientForm,
                          status_id: Number(e.target.value),
                        })
                      }
                    >
                      {clientStatuses.map((s) => (
                        <option key={s.status_id} value={s.status_id}>
                          {s.name ?? `Status #${s.status_id}`}
                          {s.is_default ? ' (Default)' : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input
                        type="number"
                        min={1}
                        required
                        className={inputClass}
                        value={clientForm.status_id}
                        onChange={(e) =>
                          setClientForm({
                            ...clientForm,
                            status_id: Number(e.target.value),
                          })
                        }
                      />
                      <span className="text-xs text-slate-500">
                        {isStatusesError
                          ? 'Statuses endpoint (/api/statuses) is not mounted yet; enter an existing status ID.'
                          : 'No client statuses found in DB yet.'}
                      </span>
                    </>
                  )}
                  {clientFieldErrors.status_id && (
                    <span className="text-xs text-red-500">
                      {clientFieldErrors.status_id}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Follow-up Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={clientForm.follow_up_date ?? ''}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, follow_up_date: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Notes</label>
                <textarea
                  rows={3}
                  className={`${inputClass} resize-y`}
                  value={clientForm.notes ?? ''}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, notes: e.target.value })
                  }
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                  onClick={() => setEditClientOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 transition-colors"
                  disabled={isSavingClient}
                >
                  {isSavingClient ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vehicle Modal */}
      {vehicleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          onClick={() => setVehicleModalOpen(false)}
        >
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
              </h2>
              <button
                type="button"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                onClick={() => setVehicleModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {vehicleFormError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
                {vehicleFormError}
              </div>
            )}
            <form onSubmit={handleSaveVehicle} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Plate Code</label>
                  <input
                    className={inputClass}
                    placeholder="B"
                    maxLength={20}
                    value={vehicleForm.plate_code}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, plate_code: e.target.value })
                    }
                  />
                  {vehicleFieldErrors.plate_code && (
                    <span className="text-xs text-red-500">
                      {vehicleFieldErrors.plate_code}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Plate Number *</label>
                  <input
                    required
                    className={inputClass}
                    placeholder="123456"
                    value={vehicleForm.plate_number}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, plate_number: e.target.value })
                    }
                  />
                  {vehicleFieldErrors.plate_number && (
                    <span className="text-xs text-red-500">
                      {vehicleFieldErrors.plate_number}
                    </span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Make</label>
                  <input
                    className={inputClass}
                    placeholder="Toyota"
                    value={vehicleForm.make}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, make: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Model</label>
                  <input
                    className={inputClass}
                    placeholder="Corolla"
                    value={vehicleForm.model}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, model: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Year</label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    className={inputClass}
                    placeholder="2022"
                    value={vehicleForm.year}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, year: e.target.value })
                    }
                  />
                  {vehicleFieldErrors.year && (
                    <span className="text-xs text-red-500">
                      {vehicleFieldErrors.year}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Color</label>
                  <input
                    className={inputClass}
                    placeholder="White"
                    value={vehicleForm.color}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, color: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Notes</label>
                <textarea
                  rows={2}
                  className={`${inputClass} resize-y`}
                  value={vehicleForm.notes}
                  onChange={(e) =>
                    setVehicleForm({ ...vehicleForm, notes: e.target.value })
                  }
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                  onClick={() => setVehicleModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 transition-colors"
                  disabled={isCreatingVehicle || isUpdatingVehicle}
                >
                  {isCreatingVehicle || isUpdatingVehicle ? 'Saving...' : 'Save Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reminder Modal */}
      {reminderModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          onClick={() => setReminderModalOpen(false)}
        >
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingReminder ? 'Edit Reminder' : 'Add Reminder'}
              </h2>
              <button
                type="button"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                onClick={() => setReminderModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {reminderFormError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
                {reminderFormError}
              </div>
            )}
            <form onSubmit={handleSaveReminder} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Title *</label>
                <input
                  required
                  className={inputClass}
                  placeholder="Call for annual inspection renewal"
                  value={reminderForm.title}
                  onChange={(e) =>
                    setReminderForm({ ...reminderForm, title: e.target.value })
                  }
                />
                {reminderFieldErrors.title && (
                  <span className="text-xs text-red-500">
                    {reminderFieldErrors.title}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Remind At *</label>
                <input
                  type="datetime-local"
                  required
                  className={inputClass}
                  value={reminderForm.remind_at}
                  onChange={(e) =>
                    setReminderForm({ ...reminderForm, remind_at: e.target.value })
                  }
                />
                {reminderFieldErrors.remind_at && (
                  <span className="text-xs text-red-500">
                    {reminderFieldErrors.remind_at}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Note</label>
                <textarea
                  rows={3}
                  className={`${inputClass} resize-y`}
                  value={reminderForm.note}
                  onChange={(e) =>
                    setReminderForm({ ...reminderForm, note: e.target.value })
                  }
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
                  onClick={() => setReminderModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 transition-colors"
                  disabled={isCreatingReminder || isUpdatingReminder}
                >
                  {isCreatingReminder || isUpdatingReminder
                    ? 'Saving...'
                    : 'Save Reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SendWhatsAppModal
        isOpen={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        fixedClient={client}
        initialPurpose={client.welcome_sent_at ? 'follow_up' : 'welcome'}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.kind === 'archive_client'
            ? 'Archive Client'
            : confirmState?.kind === 'delete_vehicle'
              ? 'Delete Vehicle'
              : confirmState?.kind === 'undo_whatsapp'
                ? 'Undo Sent Confirmation'
                : 'Delete Reminder'
        }
        message={
          confirmState?.kind === 'archive_client'
            ? `Are you sure you want to archive "${client.full_name}"? Archived clients are hidden from the active list.`
            : confirmState?.kind === 'delete_vehicle'
              ? `Are you sure you want to delete vehicle "${[confirmState.vehicle.plate_code, confirmState.vehicle.plate_number].filter(Boolean).join(' ')}"?`
              : confirmState?.kind === 'delete_reminder'
                ? `Are you sure you want to delete reminder "${confirmState.reminder.title}"?`
                : confirmState?.kind === 'undo_whatsapp'
                  ? `Remove this logged ${confirmState.message.purpose} WhatsApp message?`
                  : ''
        }
        confirmLabel={
          confirmState?.kind === 'archive_client'
            ? 'Archive Client'
            : confirmState?.kind === 'undo_whatsapp'
              ? 'Undo Confirmation'
              : 'Delete'
        }
        isLoading={
          isArchiving || isDeletingVehicle || isDeletingReminder || isUndoingWhatsApp
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}
