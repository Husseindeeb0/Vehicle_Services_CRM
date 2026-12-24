import { api } from '../store'
import type { ClientServiceItem, ClientServicesQuery } from '../types/reportTypes'
import type { PaginatedResponse } from '../types/sharedTypes'

/** ClientReportController (Reports feature). The client's deals and leads come from dealApi and leadApi. */
export const clientReportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getClientServices: build.query<PaginatedResponse<ClientServiceItem>, ClientServicesQuery>({
      query: ({ client_id, ...params }) => ({ url: `reports/clients/${client_id}/services`, params }),
      providesTags: ['Lead', 'Deal', 'Service'],
    }),
  }),
})

export const { useGetClientServicesQuery } = clientReportApi
