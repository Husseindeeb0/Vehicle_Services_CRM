import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import { pageOptions } from './pageOptions'

export type MessagePurpose = 'welcome' | 'follow_up' | 'reminder'

export interface MessageTemplate {
  message_template_id: number
  purpose?: MessagePurpose | null
  /** Only the fixed templates have one. The rules use it, so they can be edited but not deleted. */
  system_key?: 'welcome' | 'follow_up' | null
  name: string
  body: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface MessageTemplatesQuery extends PageQuery {
  purpose?: MessagePurpose
  is_active?: boolean
}

export interface StoreMessageTemplatePayload {
  purpose?: MessagePurpose | null
  name: string
  body: string
  is_active?: boolean
}

export type UpdateMessageTemplatePayload = Partial<StoreMessageTemplatePayload> & {
  message_template_id: number
}

export const messageTemplateApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMessageTemplates: builder.query<PaginatedResponse<MessageTemplate>, MessageTemplatesQuery>({
      query: (params) => ({ url: '/message-templates', params }),
      providesTags: ['MessageTemplate'],
    }),

    // The active templates for the dropdown: the next page is added while scrolling.
    getTemplateOptions: builder.infiniteQuery<PaginatedResponse<MessageTemplate>, { search: string; system_key?: 'welcome' }, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({
        url: '/message-templates',
        params: { search: queryArg.search || undefined, system_key: queryArg.system_key, is_active: true, page: pageParam },
      }),
      providesTags: ['MessageTemplate'],
    }),

    getMessageTemplate: builder.query<{ data: MessageTemplate }, number>({
      query: (id) => `/message-templates/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'MessageTemplate', id }],
    }),

    createMessageTemplate: builder.mutation<
      { message: string; data: MessageTemplate },
      StoreMessageTemplatePayload & { idempotency_key: string }
    >({
      query: ({ idempotency_key, ...body }) => ({
        url: '/message-templates',
        method: 'POST',
        headers: { 'Idempotency-Key': idempotency_key },
        body,
      }),
      invalidatesTags: ['MessageTemplate'],
    }),

    updateMessageTemplate: builder.mutation<
      { message: string; data: MessageTemplate },
      UpdateMessageTemplatePayload
    >({
      query: ({ message_template_id, ...body }) => ({
        url: `/message-templates/${message_template_id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['MessageTemplate'],
    }),

    deleteMessageTemplate: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/message-templates/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['MessageTemplate'],
    }),
  }),
})

export const {
  useGetMessageTemplatesQuery,
  useGetTemplateOptionsInfiniteQuery,
  useGetMessageTemplateQuery,
  useCreateMessageTemplateMutation,
  useUpdateMessageTemplateMutation,
  useDeleteMessageTemplateMutation,
} = messageTemplateApi
