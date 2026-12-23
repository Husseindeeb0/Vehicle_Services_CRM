import { api } from '../store'

export type MessagePurpose = 'welcome' | 'follow_up' | 'reminder'

export interface MessageTemplate {
  message_template_id: number
  purpose: MessagePurpose
  name: string
  body: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface StoreMessageTemplatePayload {
  purpose: MessagePurpose
  name: string
  body: string
  is_active?: boolean
}

export type UpdateMessageTemplatePayload = Partial<StoreMessageTemplatePayload> & {
  message_template_id: number
}

export const messageTemplateApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMessageTemplates: builder.query<
      { data: MessageTemplate[] },
      { purpose?: MessagePurpose } | void
    >({
      query: (params) => ({
        url: '/message-templates',
        params: params?.purpose ? { purpose: params.purpose } : undefined,
      }),
      providesTags: ['MessageTemplate'],
    }),

    getMessageTemplate: builder.query<{ data: MessageTemplate }, number>({
      query: (id) => `/message-templates/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'MessageTemplate', id }],
    }),

    createMessageTemplate: builder.mutation<
      { message: string; data: MessageTemplate },
      StoreMessageTemplatePayload
    >({
      query: (body) => ({
        url: '/message-templates',
        method: 'POST',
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
  useGetMessageTemplateQuery,
  useCreateMessageTemplateMutation,
  useUpdateMessageTemplateMutation,
  useDeleteMessageTemplateMutation,
} = messageTemplateApi
