import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'

export interface DealRecord {
  deal_id: number
  lead_id: number
  client: { client_id: number; full_name: string; phone: string }
  vehicle?: { vehicle_id: number; plate_code?: string | null; plate_number: string } | null
  service: { service_id: number; name: string }
  sub_service?: { sub_service_id: number; name: string } | null
  status: { status_id: number; name: string; color?: string | null; system_key?: string | null }
  cancel_reason?: string | null
  amount?: string | null
  is_invoice_sent: boolean
  invoice_sent_at?: string | null
  expires_at?: string | null
  notes?: string | null
  created_at?: string
}

export interface DealsQuery extends PageQuery {
  client_id?: number
  service_id?: number
  status_id?: number
  is_invoice_sent?: boolean
}

export const dealApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getDeals: builder.query<PaginatedResponse<DealRecord>, DealsQuery>({
      query: (params) => ({ url: '/deals', params }),
      providesTags: ['Deal'],
    }),
  }),
})

export const { useGetDealsQuery } = dealApi
