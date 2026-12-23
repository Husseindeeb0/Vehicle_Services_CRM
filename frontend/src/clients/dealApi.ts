import { api } from '../store'
import type { Deal, DealsQuery, UpdateDealRequest } from '../types/dealTypes'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'

/** DealController (Deals feature). A deal is created by converting a lead (leadApi), and never deleted. */
export const dealApi = api.injectEndpoints({
  endpoints: (build) => ({
    getDeals: build.query<PaginatedResponse<Deal>, DealsQuery>({
      query: (params) => ({ url: 'deals', params }),
      // Client and Vehicle too: a deal shows the client's name and phone, and the plate.
      providesTags: ['Deal', 'Client', 'Vehicle'],
    }),
    getDeal: build.query<Deal, number>({
      query: (dealId) => `deals/${dealId}`,
      transformResponse: (response: ItemResponse<Deal>) => response.data,
      providesTags: ['Deal', 'Client', 'Vehicle'],
    }),
    updateDeal: build.mutation<Deal, UpdateDealRequest>({
      query: ({ deal_id, ...body }) => ({ url: `deals/${deal_id}`, method: 'PATCH', body }),
      transformResponse: (response: ItemResponse<Deal>) => response.data,
      invalidatesTags: ['Deal'],
    }),
  }),
})

export const { useGetDealsQuery, useGetDealQuery, useUpdateDealMutation } = dealApi
