import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import type { Client } from './clientApi'
import type { Reminder } from './reminderApi'

export type NotificationType = 'follow_up' | 'reminder' | 'deal_expiry'

export interface AdminNotification {
  admin_notification_id: number
  type: NotificationType
  client_id: number
  reminder_id?: number | null
  deal_id?: number | null
  message: string
  due_on: string
  dedupe_key: string
  read_at?: string | null
  created_at?: string
  updated_at?: string
  client?: Client | null
  reminder?: Reminder | null
  deal?: { deal_id: number; lead_id: number; [key: string]: unknown } | null
}

export interface CheckNotificationsResponse {
  message: string
  created: {
    follow_up: number
    reminder: number
    deal_expiry: number
  }
}

export const adminNotificationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // With unread, meta.total is the number on the bell.
    getAdminNotifications: builder.query<PaginatedResponse<AdminNotification>, Pick<PageQuery, 'page'> & { unread?: boolean }>({
      query: ({ page, unread }) => ({ url: '/notifications', params: { page, unread: unread ? 1 : undefined } }),
      providesTags: ['AdminNotification'],
    }),

    checkDueNotifications: builder.mutation<CheckNotificationsResponse, void>({
      query: () => ({
        url: '/notifications/check',
        method: 'POST',
      }),
      invalidatesTags: ['AdminNotification'],
    }),

    markNotificationAsRead: builder.mutation<
      { message: string; data: AdminNotification },
      number
    >({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: ['AdminNotification'],
    }),

    markAllNotificationsAsRead: builder.mutation<
      { message: string; updated_count: number },
      void
    >({
      query: () => ({
        url: '/notifications/read-all',
        method: 'PATCH',
      }),
      invalidatesTags: ['AdminNotification'],
    }),
  }),
})

export const {
  useGetAdminNotificationsQuery,
  useCheckDueNotificationsMutation,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
} = adminNotificationApi
