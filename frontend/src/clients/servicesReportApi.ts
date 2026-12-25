import { formatLocalDay } from '../helpers/dates'
import { saveFile } from '../helpers/files'
import { api } from '../store'
import type { ServicesReport, ServicesReportQuery } from '../types/reportTypes'
import type { ItemResponse } from '../types/sharedTypes'

/** ServiceReportController (Reports feature). */
export const servicesReportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getServicesReport: build.query<ServicesReport, ServicesReportQuery>({
      query: (params) => ({ url: 'reports/services', params }),
      transformResponse: (response: ItemResponse<ServicesReport>) => response.data,
      providesTags: ['Deal', 'Lead', 'Service'],
    }),
    /** A mutation, because every click makes a new file. The file goes to the downloads and is not kept in the store. */
    exportServicesReport: build.mutation<null, ServicesReportQuery>({
      query: (params) => ({
        url: 'reports/services/export',
        params,
        responseHandler: async (response) => {
          // An error is JSON with a message, not a file.
          if (!response.ok) {
            return response.json()
          }
          saveFile(await response.blob(), `services-report-${formatLocalDay(new Date().toISOString())}.xlsx`)

          return null
        },
      }),
    }),
  }),
})

export const { useGetServicesReportQuery, useExportServicesReportMutation } = servicesReportApi
