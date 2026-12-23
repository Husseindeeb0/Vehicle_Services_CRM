import { api } from '../store'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'
import type { CreateStatusRequest, DeleteStatusRequest, Status, StatusRecord, StatusRecordsQuery, StatusType, UpdateStatusRequest } from '../types/statusTypes'

/** StatusController (Statuses feature). */
export const statusApi = api.injectEndpoints({
  endpoints: (build) => ({
    // A short list, not paginated. Also for the status dropdowns of clients, leads and deals.
    getStatuses: build.query<Status[], StatusType>({
      query: (type) => ({ url: 'statuses', params: { type } }),
      transformResponse: (response: ItemResponse<Status[]>) => response.data,
      providesTags: [{ type: 'Status', id: 'LIST' }],
    }),
    // The clients, leads or deals that have a status, to choose their new one before deleting it.
    getStatusRecords: build.query<PaginatedResponse<StatusRecord>, StatusRecordsQuery>({
      query: ({ status_id, ...params }) => ({ url: `statuses/${status_id}/records`, params }),
      // Never an old answer: records change on other pages too.
      keepUnusedDataFor: 0,
      providesTags: [{ type: 'Status', id: 'RECORDS' }],
    }),
    createStatus: build.mutation<Status, CreateStatusRequest>({
      query: (body) => ({ url: 'statuses', method: 'POST', body }),
      transformResponse: (response: ItemResponse<Status>) => response.data,
      invalidatesTags: [{ type: 'Status', id: 'LIST' }],
    }),
    updateStatus: build.mutation<Status, UpdateStatusRequest>({
      query: ({ status_id, ...body }) => ({ url: `statuses/${status_id}`, method: 'PATCH', body }),
      transformResponse: (response: ItemResponse<Status>) => response.data,
      // Clients, leads and deals show the name and color of their status.
      invalidatesTags: [{ type: 'Status', id: 'LIST' }, 'Client', 'Lead', 'Deal'],
    }),
    deleteStatus: build.mutation<void, DeleteStatusRequest>({
      query: ({ status_id, ...body }) => ({ url: `statuses/${status_id}`, method: 'DELETE', body }),
      // Refused: its records may have changed, so they load again. Deleted: they no longer exist, only the lists do.
      invalidatesTags: (_result, error) => (error ? [{ type: 'Status', id: 'RECORDS' }] : [{ type: 'Status', id: 'LIST' }, 'Client', 'Lead', 'Deal']),
    }),
  }),
})

export const {
  useGetStatusesQuery,
  useGetStatusRecordsQuery,
  useCreateStatusMutation,
  useUpdateStatusMutation,
  useDeleteStatusMutation,
} = statusApi
