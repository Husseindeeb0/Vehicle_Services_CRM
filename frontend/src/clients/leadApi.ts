import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'

export interface LeadRecord {
  lead_id: number
  client: { client_id: number; full_name: string; phone: string }
  vehicle?: { vehicle_id: number; plate_code?: string | null; plate_number: string } | null
  service: { service_id: number; name: string }
  sub_service?: { sub_service_id: number; name: string } | null
  status: { status_id: number; name: string; color?: string | null; system_key?: string | null }
  loss_reason?: { loss_reason_id: number; name: string } | null
  amount?: string | null
  due_date?: string | null
  is_overdue: boolean
  closed_at?: string | null
  notes?: string | null
  deal_id?: number | null
  created_at?: string
}

export interface LeadsQuery extends PageQuery {
  client_id?: number
  service_id?: number
  status_id?: number
  overdue?: boolean
}

export const leadApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getLeads: builder.query<PaginatedResponse<LeadRecord>, LeadsQuery>({
      query: (params) => ({ url: '/leads', params }),
      providesTags: ['Lead'],
    }),
  }),
})

export const { useGetLeadsQuery } = leadApi
