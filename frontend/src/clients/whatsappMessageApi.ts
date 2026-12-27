import { api } from '../store'
import type { ClientAndService } from '../types/leadTypes'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import type { Client } from './clientApi'
import type { MessagePurpose, MessageTemplate } from './messageTemplateApi'
import { pageOptions } from './pageOptions'

export interface WhatsAppMessage {
  whatsapp_message_id: number
  client_id: number
  lead_id?: number | null
  message_template_id?: number | null
  purpose?: MessagePurpose | null
  phone: string
  body: string
  created_at?: string
  updated_at?: string
  client?: Client | null
  template?: MessageTemplate | null
}

export interface WhatsAppMessagesQuery extends PageQuery {
  client_id?: number
  purpose?: MessagePurpose
}

/** What a message can be about: an open lead, or a lead whose deal is active (then it has a deal_id). */
export interface MessageLead extends ClientAndService {
  lead_id: number
  deal_id: number | null
  /** 2026-12-25, only for a deal. */
  expires_at: string | null
}

export interface PrepareWhatsAppMessagePayload {
  client_id: number
  message_template_id?: number | null
  /** null = General. */
  lead_id?: number | null
  /** The text to check and fill. Left out = the template's text. */
  body?: string | null
}

export interface PreparedWhatsAppMessage {
  client_id: number
  lead_id: number | null
  message_template_id: number | null
  phone: string
  body: string
  wa_url: string
}

export interface StoreWhatsAppMessagePayload {
  client_id: number
  lead_id?: number | null
  /** It decides the rules: a welcome once, a follow-up once a day. */
  message_template_id?: number | null
  phone: string
  body: string
}

export const whatsappMessageApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWhatsAppMessages: builder.query<PaginatedResponse<WhatsAppMessage>, WhatsAppMessagesQuery>({
      query: (params) => ({ url: '/whatsapp-messages', params }),
      providesTags: ['WhatsAppMessage'],
    }),

    // The newest first, so the first one is the form's default. The next page is added while scrolling.
    getMessageLeads: builder.infiniteQuery<PaginatedResponse<MessageLead>, { client_id: number; search: string }, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({ url: '/whatsapp-messages/leads', params: { client_id: queryArg.client_id, search: queryArg.search || undefined, page: pageParam } }),
      providesTags: ['Lead', 'Deal', 'Client', 'Vehicle'],
    }),

    // A query, although it is a POST: it saves nothing, and the answer belongs to the chosen client, lead and template.
    // Not kept after the form closes, because a message sent in the meantime can change the answer.
    getFilledTemplate: builder.query<PreparedWhatsAppMessage, { client_id: number; lead_id: number | null; message_template_id: number }>({
      query: (body) => ({ url: '/whatsapp-messages/prepare', method: 'POST', body }),
      transformResponse: (response: { data: PreparedWhatsAppMessage }) => response.data,
      keepUnusedDataFor: 0,
    }),

    prepareWhatsAppMessage: builder.mutation<
      { data: PreparedWhatsAppMessage },
      PrepareWhatsAppMessagePayload
    >({
      query: (body) => ({
        url: '/whatsapp-messages/prepare',
        method: 'POST',
        body,
      }),
    }),

    logWhatsAppMessage: builder.mutation<
      { message: string; data: WhatsAppMessage },
      StoreWhatsAppMessagePayload & { idempotency_key: string }
    >({
      query: ({ idempotency_key, ...body }) => ({
        url: '/whatsapp-messages',
        method: 'POST',
        headers: { 'Idempotency-Key': idempotency_key },
        body,
      }),
      invalidatesTags: ['WhatsAppMessage', 'Client'],
    }),

    undoWhatsAppMessage: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/whatsapp-messages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['WhatsAppMessage', 'Client'],
    }),
  }),
})

export const {
  useGetWhatsAppMessagesQuery,
  useGetMessageLeadsInfiniteQuery,
  useGetFilledTemplateQuery,
  usePrepareWhatsAppMessageMutation,
  useLogWhatsAppMessageMutation,
  useUndoWhatsAppMessageMutation,
} = whatsappMessageApi
