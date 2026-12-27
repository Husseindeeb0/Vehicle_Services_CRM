import { downloadExcel } from '../helpers/files'
import { api } from '../store'
import type { ClientServiceItem, ClientServicesQuery } from '../types/reportTypes'
import type { PaginatedResponse } from '../types/sharedTypes'

/** ClientReportController (Reports feature). The clients, and a client's deals and leads, come from clientApi, dealApi and leadApi. */
export const clientReportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getClientServices: build.query<PaginatedResponse<ClientServiceItem>, ClientServicesQuery>({
      query: ({ client_id, ...params }) => ({
        url: `reports/clients/${client_id}/services`,
        params,
      }),
      providesTags: ['Lead', 'Deal', 'Service'],
    }),
    /** All clients that match the search. Mutations, because every click makes a new file, which is not kept in the store. */
    exportClientsReport: build.mutation<null, { search?: string }>({
      query: (params) => ({
        url: 'reports/clients/export',
        params,
        responseHandler: downloadExcel('clients-report'),
      }),
    }),
    /** Everything about one client. */
    exportClientReport: build.mutation<null, number>({
      query: (clientId) => ({
        url: `reports/clients/${clientId}/export`,
        responseHandler: downloadExcel(`client-${clientId}-report`),
      }),
    }),
  }),
})

export const {
  useGetClientServicesQuery,
  useExportClientsReportMutation,
  useExportClientReportMutation,
} = clientReportApi
