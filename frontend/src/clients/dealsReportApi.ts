import { formatLocalDay } from '../helpers/dates'
import { saveFile } from '../helpers/files'
import { api } from '../store'
import type { DealReportItem, DealsReportQuery, DealsReportSummary } from '../types/reportTypes'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'

/** DealReportController (Reports feature). */
export const dealsReportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getDealsReport: build.query<PaginatedResponse<DealReportItem>, DealsReportQuery & { page: number }>({
      query: (params) => ({ url: 'reports/deals', params }),
      // Client and Vehicle too: the report shows the client's details and the car.
      providesTags: ['Deal', 'Client', 'Vehicle'],
    }),
    getDealsReportSummary: build.query<DealsReportSummary, DealsReportQuery>({
      query: (params) => ({ url: 'reports/deals/summary', params }),
      transformResponse: (response: ItemResponse<DealsReportSummary>) => response.data,
      providesTags: ['Deal'],
    }),
    /** A mutation, because every click makes a new file. The file goes to the downloads and is not kept in the store. */
    exportDealsReport: build.mutation<null, DealsReportQuery>({
      query: (params) => ({
        url: 'reports/deals/export',
        params,
        responseHandler: async (response) => {
          // An error is JSON with a message, not a file.
          if (!response.ok) {
            return response.json()
          }
          saveFile(await response.blob(), `deals-report-${formatLocalDay(new Date().toISOString())}.xlsx`)

          return null
        },
      }),
    }),
  }),
})

export const { useGetDealsReportQuery, useGetDealsReportSummaryQuery, useExportDealsReportMutation } = dealsReportApi
