import { api } from '../store'
import type { Client } from './clientApi'
import type { MessagePurpose, MessageTemplate } from './messageTemplateApi'

export interface WhatsAppMessage {
  whatsapp_message_id: number
  client_id: number
  lead_id?: number | null
  message_template_id?: number | null
  purpose: MessagePurpose
  phone: string
  body: string
  created_at?: string
  updated_at?: string
  client?: Client | null
  template?: MessageTemplate | null
}

export interface PrepareWhatsAppMessagePayload {
  client_id: number
  message_template_id?: number | null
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
  purpose: MessagePurpose
  phone: string
  body: string
}

export const whatsappMessageApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWhatsAppMessages: builder.query<{ data: WhatsAppMessage[] }, number | void>({
      query: (clientId) => ({
        url: '/whatsapp-messages',
        params: clientId ? { client_id: clientId } : undefined,
      }),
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
