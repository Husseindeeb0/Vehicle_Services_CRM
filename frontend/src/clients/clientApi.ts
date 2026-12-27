import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import type { Status } from '../types/statusTypes'
import { pageOptions } from './pageOptions'

export interface Vehicle {
  vehicle_id: number
  client_id: number
  plate_code?: string | null
  plate_number: string
  make?: string | null
  model?: string | null
  year?: number | null
  color?: string | null
  notes?: string | null
}

export interface ClientReminderSummary {
  reminder_id: number
  client_id: number
  title: string
  note?: string | null
  remind_at: string
  done_at?: string | null
}

export interface Client {
  client_id: number
  full_name: string
  phone: string
  email?: string | null
  address?: string | null
  status_id: number
  follow_up_date?: string | null
  welcome_sent_at?: string | null
  archived_at?: string | null
  notes?: string | null
  status?: Status | null
  vehicles?: Vehicle[]
  reminders?: ClientReminderSummary[]
  /** Only from getClient. */
  vehicles_count?: number
  reminders_count?: number
  whatsapp_messages_count?: number
}

export interface ClientsQuery extends PageQuery {
  include_archived?: boolean
  /** Only clients whose follow-up date is today or earlier. */
  follow_up_due?: boolean
}

export interface StoreClientPayload {
  full_name: string
  phone: string
  email?: string | null
  address?: string | null
  status_id: number
  follow_up_date?: string | null
  notes?: string | null
}

export interface ClientVehiclePayload {
  vehicle_id?: number
  plate_code?: string | null
  plate_number: string
  make?: string | null
  model?: string | null
  year?: number | null
  color?: string | null
  notes?: string | null
}

export type UpdateClientPayload = Partial<StoreClientPayload> & {
  client_id: number
  vehicles?: ClientVehiclePayload[]
}

export const clientApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getClients: builder.query<PaginatedResponse<Client>, ClientsQuery>({
      query: (params) => ({ url: '/clients', params }),
      providesTags: ['Client'],
    }),

    // The same list for dropdowns: the next page is added while scrolling. The argument is the search.
    getClientOptions: builder.infiniteQuery<PaginatedResponse<Client>, string, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({ url: '/clients', params: { search: queryArg || undefined, page: pageParam } }),
      providesTags: ['Client'],
    }),

    getClient: builder.query<{ data: Client }, number>({
      query: (id) => `/clients/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Client', id }],
    }),

    createClient: builder.mutation<{ message: string; data: Client }, StoreClientPayload & { idempotency_key: string }>({
      query: ({ idempotency_key, ...body }) => ({
        url: '/clients',
        method: 'POST',
        headers: { 'Idempotency-Key': idempotency_key },
        body,
      }),
      invalidatesTags: ['Client'],
    }),

    updateClient: builder.mutation<{ message: string; data: Client }, UpdateClientPayload>({
      query: ({ client_id, ...body }) => ({
        url: `/clients/${client_id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { client_id }) => [
        'Client',
        { type: 'Client', id: client_id },
      ],
    }),

    archiveClient: builder.mutation<{ message: string; data: Client }, number>({
      query: (id) => ({
        url: `/clients/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => ['Client', { type: 'Client', id }],
    }),

    deleteClient: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/clients/${id}/force`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => ['Client', { type: 'Client', id }, 'AdminNotification'],
    }),
  }),
})

export const {
  useGetClientsQuery,
  useGetClientOptionsInfiniteQuery,
  useGetClientQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
  useArchiveClientMutation,
  useDeleteClientMutation,
} = clientApi