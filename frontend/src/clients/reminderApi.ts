import { api } from '../store'
import type { Client } from './clientApi'

export interface Reminder {
  reminder_id: number
  client_id: number
  title: string
  note?: string | null
  remind_at: string
  done_at?: string | null
  created_at?: string
  updated_at?: string
  client?: Client | null
}

export interface StoreReminderPayload {
  client_id: number
  title: string
  note?: string | null
  remind_at: string
}

export interface UpdateReminderPayload {
  reminder_id: number
  title?: string
  note?: string | null
  remind_at?: string
  done_at?: string | null
}

export const reminderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getReminders: builder.query<
      { data: Reminder[] },
      { clientId?: number; pending?: boolean } | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {}
        if (params?.clientId) queryParams.client_id = params.clientId
        if (params?.pending) queryParams.pending = 1
        return {
          url: '/reminders',
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        }
      },
      providesTags: ['Reminder'],
    }),

    getReminder: builder.query<{ data: Reminder }, number>({
      query: (id) => `/reminders/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Reminder', id }],
    }),

    createReminder: builder.mutation<{ message: string; data: Reminder }, StoreReminderPayload>({
      query: (body) => ({
        url: '/reminders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Reminder', 'Client'],
    }),

    updateReminder: builder.mutation<{ message: string; data: Reminder }, UpdateReminderPayload>({
      query: ({ reminder_id, ...body }) => ({
        url: `/reminders/${reminder_id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Reminder', 'Client'],
    }),

    markReminderDone: builder.mutation<{ message: string; data: Reminder }, number>({
      query: (id) => ({
        url: `/reminders/${id}/done`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Reminder', 'Client', 'AdminNotification'],
    }),

    deleteReminder: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/reminders/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Reminder', 'Client', 'AdminNotification'],
    }),
  }),
})

export const {
  useGetRemindersQuery,
  useGetReminderQuery,
  useCreateReminderMutation,
  useUpdateReminderMutation,
  useMarkReminderDoneMutation,
  useDeleteReminderMutation,
} = reminderApi
