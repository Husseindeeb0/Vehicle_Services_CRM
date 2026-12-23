import { Archive, Car, Eye, MessageCircle, Pencil, Plus, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  useArchiveClientMutation,
  useCreateClientMutation,
  useGetClientsQuery,
  useGetClientStatusesQuery,
  useUpdateClientMutation,
  type Client,
  type StoreClientPayload,
} from '../../../clients/clientApi'
import { useCreateVehicleMutation } from '../../../clients/vehicleApi'
import ConfirmModal from '../../../components/common/ConfirmModal'
import SendWhatsAppModal from '../../../components/whatsapp/SendWhatsAppModal'
import { getErrorMessage, getValidationErrors } from '../../../store'

const emptyForm: StoreClientPayload = {
  full_name: '',
  phone: '',
  email: '',
  address: '',
  status_id: 1,
  follow_up_date: '',
  notes: '',
}

interface InitialVehicleForm {
  plate_code: string
  plate_number: string
  make: string
  model: string
  year: string
  color: string
}

const emptyVehicleForm: InitialVehicleForm = {
  plate_code: '',
  plate_number: '',
  make: '',
  model: '',
  year: '',
  color: '',
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15'
const labelClass = 'text-sm font-medium text-slate-800'

export default function Clients() {
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [createdClientPendingVehicle, setCreatedClientPendingVehicle] =
    useState<Client | null>(null)
  const [form, setForm] = useState<StoreClientPayload>(emptyForm)
  const [vehicleForm, setVehicleForm] =
    useState<InitialVehicleForm>(emptyVehicleForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [whatsappClient, setWhatsappClient] = useState<Client | null>(null)
  const [confirmArchiveClient, setConfirmArchiveClient] =
    useState<Client | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))

  const { data, isLoading, isError, error } = useGetClientsQuery({
    includeArchived: showArchived,
  })
  const { data: statusesRes, isError: isStatusesError } =
    useGetClientStatusesQuery()
  const [createClient, { isLoading: isCreating }] = useCreateClientMutation()
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation()
  const [createVehicle, { isLoading: isCreatingVehicle }] =
    useCreateVehicleMutation()
  const [archiveClient, { isLoading: isArchiving }] = useArchiveClientMutation()

  const clients = useMemo(() => data?.data ?? [], [data])
  const clientStatuses = useMemo(() => statusesRes?.data ?? [], [statusesRes])
  const defaultStatusId = useMemo(() => {
    const def = clientStatuses.find((s) => s.is_default)
    return def?.status_id ?? clientStatuses[0]?.status_id ?? 1
  }, [clientStatuses])

  const stats = useMemo(() => {
    const active = clients.filter((c) => !c.archived_at).length
    const archived = clients.filter((c) => Boolean(c.archived_at)).length
    const followUpsDue = clients.filter(
      (c) => !c.archived_at && c.follow_up_date && c.follow_up_date.slice(0, 10) <= todayIso
    ).length
    return { total: clients.length, active, archived, followUpsDue }
  }, [clients, todayIso])

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) => {
      const vehiclesText = (c.vehicles ?? [])
        .map((v) => `${v.plate_code ?? ''} ${v.plate_number} ${v.make ?? ''} ${v.model ?? ''}`)
        .join(' ')
        .toLowerCase()
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        vehiclesText.includes(q)
      )
    })
  }, [clients, search])

  const openCreateModal = () => {
    setEditingClient(null)
    setCreatedClientPendingVehicle(null)
    setForm({ ...emptyForm, status_id: defaultStatusId })
    setVehicleForm(emptyVehicleForm)
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEditModal = (client: Client) => {
    setEditingClient(client)
    setCreatedClientPendingVehicle(null)
    setForm({
      full_name: client.full_name,
      phone: client.phone,
      email: client.email ?? '',
      address: client.address ?? '',
      status_id: client.status_id,
      follow_up_date: client.follow_up_date ? client.follow_up_date.slice(0, 10) : '',
      notes: client.notes ?? '',
    })
    setVehicleForm(emptyVehicleForm)
    setFormError(null)
    setFieldErrors({})
    setModalOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const resolvedStatusId =
      clientStatuses.length > 0 &&
      !clientStatuses.some((s) => s.status_id === form.status_id)
        ? defaultStatusId
        : Number(form.status_id)

    const payload: StoreClientPayload = {
      ...form,
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email?.trim() || null,
      address: form.address?.trim() || null,
      follow_up_date: form.follow_up_date || null,
      notes: form.notes?.trim() || null,
      status_id: resolvedStatusId,
    }

    const hasAnyVehicleInput = Boolean(
      vehicleForm.plate_code.trim() ||
        vehicleForm.plate_number.trim() ||
        vehicleForm.make.trim() ||
        vehicleForm.model.trim() ||
        vehicleForm.year.trim() ||
        vehicleForm.color.trim()
    )

    if (!editingClient && hasAnyVehicleInput && !vehicleForm.plate_number.trim()) {
      setFieldErrors({
        plate_number: 'Plate number is required when adding a vehicle.',
      })
      setFormError('Please enter a plate number for the vehicle, or clear the vehicle fields.')
      return
    }

    try {
      if (editingClient) {
        await updateClient({ client_id: editingClient.client_id, ...payload }).unwrap()
      } else {
        const targetClient =
          createdClientPendingVehicle ?? (await createClient(payload).unwrap()).data
        if (!createdClientPendingVehicle) {
          setCreatedClientPendingVehicle(targetClient)
        }

        if (vehicleForm.plate_number.trim()) {
          await createVehicle({
            client_id: targetClient.client_id,
            plate_code: vehicleForm.plate_code.trim() || null,
            plate_number: vehicleForm.plate_number.trim(),
            make: vehicleForm.make.trim() || null,
            model: vehicleForm.model.trim() || null,
            year: vehicleForm.year ? Number(vehicleForm.year) : null,
            color: vehicleForm.color.trim() || null,
          }).unwrap()
        }
      }
      setCreatedClientPendingVehicle(null)
      setModalOpen(false)
    } catch (err) {
      setFieldErrors(getValidationErrors(err))
      setFormError(getErrorMessage(err))
    }
  }

  const handleArchiveConfirm = async () => {
    if (!confirmArchiveClient) return
    setActionError(null)
    try {
      await archiveClient(confirmArchiveClient.client_id).unwrap()
      setConfirmArchiveClient(null)
    } catch (err) {
      setActionError(getErrorMessage(err))
      setConfirmArchiveClient(null)
    }
  }

  const renderVehicleSummary = (client: Client) => {
    const vehicles = client.vehicles ?? []
    if (vehicles.length === 0) {
      return <span className="text-sm text-slate-500">No vehicle</span>
    }
    const first = vehicles[0]
    const label = [first.make, first.model].filter(Boolean).join(' ') || 'Vehicle'
    const plate = [first.plate_code, first.plate_number].filter(Boolean).join(' ')
    return (
      <div>
        <div className="text-slate-900">{label}</div>
        <small className="text-xs text-slate-500">
          {plate}
          {vehicles.length > 1 ? ` (+${vehicles.length - 1} more)` : ''}
        </small>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-slate-900">Clients</h1>
          <p className="text-sm text-slate-500">
            Manage car owners, their vehicles, and follow-ups.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer transition-colors whitespace-nowrap"
          onClick={openCreateModal}
        >
          <Plus size={16} />
          <span>Add Client</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Visible Clients
          </span>
          <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active
          </span>
          <span className="text-2xl font-bold text-slate-900">{stats.active}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Follow-Ups Due
          </span>
          <span className="text-2xl font-bold text-slate-900">{stats.followUpsDue}</span>
        </div>
        {showArchived && (
          <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4.5 py-4 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Archived
            </span>
            <span className="text-2xl font-bold text-slate-900">{stats.archived}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <input
          type="text"
          className="min-w-[240px] max-w-[380px] flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
          placeholder="Search by name, phone, email, or plate..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Show Archived
        </label>
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
          {actionError}
        </div>
      )}
      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
          Loading clients...
        </div>
      )}
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-100 px-5 py-8 text-center text-sm text-red-600">
          {getErrorMessage(error)}
        </div>
      )}

      {!isLoading && !isError && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Client
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Phone
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Vehicle
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Status
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Follow-up
                  </th>
                  <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No clients found.
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => (
                    <tr
                      key={client.client_id}
                      className={`border-b border-slate-200 last:border-b-0 hover:bg-slate-50 ${
                        client.archived_at ? 'bg-slate-50 opacity-60' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <div>
                          <Link
                            to={`/clients/${client.client_id}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {client.full_name}
                          </Link>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {client.email && <span>{client.email}</span>}
                          {client.welcome_sent_at && (
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 whitespace-nowrap">
                              Welcome sent
                            </span>
                          )}
                          {client.archived_at && (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                              Archived
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-800">
                        {client.phone}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        {renderVehicleSummary(client)}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
                          {client.status?.name ?? `Status #${client.status_id}`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-700">
                        {client.follow_up_date ? client.follow_up_date.slice(0, 10) : '—'}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            to={`/clients/${client.client_id}`}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                          >
                            <Eye size={14} />
                            <span>Details</span>
                          </Link>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors whitespace-nowrap"
                            onClick={() => openEditModal(client)}
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </button>
                          {!client.archived_at && (
                            <>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 cursor-pointer transition-colors whitespace-nowrap"
                                onClick={() => setWhatsappClient(client)}
                              >
                                <MessageCircle size={14} />
                                <span>WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 cursor-pointer transition-colors whitespace-nowrap"
                                onClick={() => setConfirmArchiveClient(client)}
                              >
                                <Archive size={14} />
                                <span>Archive</span>
                              </button>
                            </>
                          )}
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
                {editingClient ? 'Edit Client' : 'Add New Client'}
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

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="client-name" className={labelClass}>
                  Full Name *
                </label>
                <input
                  id="client-name"
                  className={inputClass}
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
                {fieldErrors.full_name && (
                  <span className="text-xs text-red-500">{fieldErrors.full_name}</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="client-phone" className={labelClass}>
                    Phone *
                  </label>
                  <input
                    id="client-phone"
                    className={inputClass}
                    required
                    placeholder="96171123456"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  {fieldErrors.phone && (
                    <span className="text-xs text-red-500">{fieldErrors.phone}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="client-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="client-email"
                    className={inputClass}
                    type="email"
                    value={form.email ?? ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  {fieldErrors.email && (
                    <span className="text-xs text-red-500">{fieldErrors.email}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="client-address" className={labelClass}>
                  Address
                </label>
                <input
                  id="client-address"
                  className={inputClass}
                  value={form.address ?? ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
                {fieldErrors.address && (
                  <span className="text-xs text-red-500">{fieldErrors.address}</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="client-status" className={labelClass}>
                    Status *
                  </label>
                  {clientStatuses.length > 0 ? (
                    <select
                      id="client-status"
                      className={inputClass}
                      required
                      value={
                        clientStatuses.some((s) => s.status_id === form.status_id)
                          ? form.status_id
                          : defaultStatusId
                      }
                      onChange={(e) =>
                        setForm({ ...form, status_id: Number(e.target.value) })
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
                        id="client-status"
                        className={inputClass}
                        type="number"
                        min={1}
                        required
                        value={form.status_id}
                        onChange={(e) =>
                          setForm({ ...form, status_id: Number(e.target.value) })
                        }
                      />
                      <span className="text-xs text-slate-500">
                        {isStatusesError
                          ? 'Statuses endpoint (/api/statuses) is not mounted yet; enter an existing status ID.'
                          : 'No client statuses found in DB yet (run StatusSeeder).'}
                      </span>
                    </>
                  )}
                  {fieldErrors.status_id && (
                    <span className="text-xs text-red-500">{fieldErrors.status_id}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="client-followup" className={labelClass}>
                    Follow-up Date
                  </label>
                  <input
                    id="client-followup"
                    className={inputClass}
                    type="date"
                    value={form.follow_up_date ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, follow_up_date: e.target.value })
                    }
                  />
                  {fieldErrors.follow_up_date && (
                    <span className="text-xs text-red-500">
                      {fieldErrors.follow_up_date}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="client-notes" className={labelClass}>
                  Notes
                </label>
                <textarea
                  id="client-notes"
                  className={`${inputClass} resize-y`}
                  rows={3}
                  value={form.notes ?? ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
                {fieldErrors.notes && (
                  <span className="text-xs text-red-500">{fieldErrors.notes}</span>
                )}
              </div>

              {!editingClient && (
                <div className="mt-1 flex flex-col gap-3.5 border-t border-slate-200 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Car size={16} />
                      <span>First Vehicle (Optional)</span>
                    </span>
                    <span className="text-xs font-normal text-slate-500">
                      You can add more vehicles in Client Details
                    </span>
                  </div>

                  {createdClientPendingVehicle && (
                    <div className="rounded-lg border border-amber-200 bg-amber-100 px-3.5 py-2.5 text-sm text-amber-800">
                      Client &ldquo;{createdClientPendingVehicle.full_name}&rdquo; was saved.
                      Fix the vehicle details below or clear them and click Save to finish.
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="veh-plate-code" className={labelClass}>
                        Plate Code
                      </label>
                      <input
                        id="veh-plate-code"
                        className={inputClass}
                        placeholder="B"
                        maxLength={20}
                        value={vehicleForm.plate_code}
                        onChange={(e) =>
                          setVehicleForm({ ...vehicleForm, plate_code: e.target.value })
                        }
                      />
                      {fieldErrors.plate_code && (
                        <span className="text-xs text-red-500">
                          {fieldErrors.plate_code}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="veh-plate-number" className={labelClass}>
                        Plate Number
                      </label>
                      <input
                        id="veh-plate-number"
                        className={inputClass}
                        placeholder="123456"
                        value={vehicleForm.plate_number}
                        onChange={(e) =>
                          setVehicleForm({ ...vehicleForm, plate_number: e.target.value })
                        }
                      />
                      {fieldErrors.plate_number && (
                        <span className="text-xs text-red-500">
                          {fieldErrors.plate_number}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="veh-make" className={labelClass}>
                        Make
                      </label>
                      <input
                        id="veh-make"
                        className={inputClass}
                        placeholder="Toyota"
                        value={vehicleForm.make}
                        onChange={(e) =>
                          setVehicleForm({ ...vehicleForm, make: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="veh-model" className={labelClass}>
                        Model
                      </label>
                      <input
                        id="veh-model"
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
                      <label htmlFor="veh-year" className={labelClass}>
                        Year
                      </label>
                      <input
                        id="veh-year"
                        className={inputClass}
                        type="number"
                        min={1900}
                        max={2100}
                        placeholder="2022"
                        value={vehicleForm.year}
                        onChange={(e) =>
                          setVehicleForm({ ...vehicleForm, year: e.target.value })
                        }
                      />
                      {fieldErrors.year && (
                        <span className="text-xs text-red-500">{fieldErrors.year}</span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="veh-color" className={labelClass}>
                        Color
                      </label>
                      <input
                        id="veh-color"
                        className={inputClass}
                        placeholder="White"
                        value={vehicleForm.color}
                        onChange={(e) =>
                          setVehicleForm({ ...vehicleForm, color: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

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
                  className="inline-flex items-center justify-center rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-colors"
                  disabled={isCreating || isUpdating || isCreatingVehicle}
                >
                  {isCreating || isUpdating || isCreatingVehicle ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SendWhatsAppModal
        isOpen={Boolean(whatsappClient)}
        onClose={() => setWhatsappClient(null)}
        fixedClient={whatsappClient}
        initialPurpose={whatsappClient?.welcome_sent_at ? 'follow_up' : 'welcome'}
      />

      <ConfirmModal
        isOpen={Boolean(confirmArchiveClient)}
        title="Archive Client"
        message={
          confirmArchiveClient
            ? `Are you sure you want to archive "${confirmArchiveClient.full_name}"? Archived clients are hidden from the active list but their history is preserved.`
            : ''
        }
        confirmLabel="Archive Client"
        isLoading={isArchiving}
        onConfirm={handleArchiveConfirm}
        onCancel={() => setConfirmArchiveClient(null)}
      />
    </div>
  )
}
