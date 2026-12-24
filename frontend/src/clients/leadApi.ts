import { api } from '../store'
import type { CreateLeadRequest, Lead, LeadsQuery, UpdateLeadRequest } from '../types/leadTypes'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'

/** LeadController (Leads feature). */
export const leadApi = api.injectEndpoints({
  endpoints: (build) => ({
    getLeads: build.query<PaginatedResponse<Lead>, LeadsQuery>({
      query: (params) => ({ url: 'leads', params }),
      // Client and Vehicle too: a lead shows the client's name and phone, and the plate.
      providesTags: ['Lead', 'Client', 'Vehicle'],
    }),
    createLead: build.mutation<Lead, CreateLeadRequest>({
      query: (body) => ({ url: 'leads', method: 'POST', body }),
      transformResponse: (response: ItemResponse<Lead>) => response.data,
      invalidatesTags: ['Lead'],
    }),
    updateLead: build.mutation<Lead, UpdateLeadRequest>({
      query: ({ lead_id, ...body }) => ({ url: `leads/${lead_id}`, method: 'PATCH', body }),
      transformResponse: (response: ItemResponse<Lead>) => response.data,
      invalidatesTags: ['Lead'],
    }),
    /** Creates the deal. The answer is the lead, now won, with its new deal_id. */
    convertLead: build.mutation<Lead, number>({
      query: (leadId) => ({ url: `leads/${leadId}/convert`, method: 'POST' }),
      transformResponse: (response: ItemResponse<Lead>) => response.data,
      invalidatesTags: ['Lead', 'Deal'],
    }),
    // Refused for a lead with a deal, so the deals never change.
    deleteLead: build.mutation<void, number>({
      query: (leadId) => ({ url: `leads/${leadId}`, method: 'DELETE' }),
      invalidatesTags: ['Lead'],
    }),
  }),
})

export const { useGetLeadsQuery, useCreateLeadMutation, useUpdateLeadMutation, useConvertLeadMutation, useDeleteLeadMutation } = leadApi
