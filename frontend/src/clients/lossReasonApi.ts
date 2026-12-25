import { api } from '../store'
import type { CreateLossReasonRequest, LossReason, LossReasonOptionsQuery, LossReasonsQuery, UpdateLossReasonRequest } from '../types/lossReasonTypes'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'
import { pageOptions } from './pageOptions'

/** LossReasonController (LossReasons feature). */
export const lossReasonApi = api.injectEndpoints({
  endpoints: (build) => ({
    getLossReasons: build.query<PaginatedResponse<LossReason>, LossReasonsQuery>({
      query: (params) => ({ url: 'loss-reasons', params }),
      providesTags: ['LossReason'],
    }),
    /** For dropdowns: the active reasons that fit a service. Adds the next page while scrolling. */
    getLossReasonOptions: build.infiniteQuery<PaginatedResponse<LossReason>, LossReasonOptionsQuery, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({
        url: 'loss-reasons',
        params: { page: pageParam, search: queryArg.search || undefined, service_id: queryArg.service_id, is_active: true },
      }),
      providesTags: ['LossReason'],
    }),
    createLossReason: build.mutation<LossReason, CreateLossReasonRequest & { idempotency_key: string }>({
      query: ({ idempotency_key, ...body }) => ({ url: 'loss-reasons', method: 'POST', headers: { 'Idempotency-Key': idempotency_key }, body }),
      transformResponse: (response: ItemResponse<LossReason>) => response.data,
      invalidatesTags: ['LossReason'],
    }),
    updateLossReason: build.mutation<LossReason, UpdateLossReasonRequest>({
      query: ({ loss_reason_id, ...body }) => ({ url: `loss-reasons/${loss_reason_id}`, method: 'PATCH', body }),
      transformResponse: (response: ItemResponse<LossReason>) => response.data,
      // Lost leads show the name of their reason.
      invalidatesTags: ['LossReason', 'Lead'],
    }),
    // Refused while a lead uses the reason, so no other list changes.
    deleteLossReason: build.mutation<void, number>({
      query: (lossReasonId) => ({ url: `loss-reasons/${lossReasonId}`, method: 'DELETE' }),
      invalidatesTags: ['LossReason'],
    }),
  }),
})

export const { useGetLossReasonsQuery, useGetLossReasonOptionsInfiniteQuery, useCreateLossReasonMutation, useUpdateLossReasonMutation, useDeleteLossReasonMutation } = lossReasonApi
