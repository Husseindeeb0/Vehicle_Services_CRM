import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import type { Client } from './clientApi'
import type { MessagePurpose, MessageTemplate } from './messageTemplateApi'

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

export interface PrepareWhatsAppMessagePayload {
  client_id: number
  message_template_id?: number | null
  /** Refuses a second follow-up on the same day before WhatsApp opens. */
  purpose?: MessagePurpose
  lead_id?: number | null
  deal_id?: number | null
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
  message_template_id?: number | null
  purpose?: MessagePurpose | null
  phone: string
  body: string
}

export const whatsappMessageApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWhatsAppMessages: builder.query<PaginatedResponse<WhatsAppMessage>, WhatsAppMessagesQuery>({
      query: (params) => ({ url: '/whatsapp-messages', params }),
      providesTags: ['WhatsAppMessage'],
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
      StoreWhatsAppMessagePayload
    >({
      query: (body) => ({
        url: '/whatsapp-messages',
        method: 'POST',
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
  usePrepareWhatsAppMessageMutation,
  useLogWhatsAppMessageMutation,
  useUndoWhatsAppMessageMutation,
} = whatsappMessageApi
