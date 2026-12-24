import { api } from '../store'
import type { CreateServiceRequest, Service, ServiceOptionsQuery, ServicesQuery, SubService, SubServiceOptionsQuery, UpdateServiceRequest } from '../types/serviceTypes'
import type { ItemResponse, PaginatedResponse } from '../types/sharedTypes'
import { pageOptions } from './pageOptions'

/** ServiceController and SubServiceController (ServiceCatalog feature). Sub-services are sent and saved inside their service. */
export const serviceApi = api.injectEndpoints({
  endpoints: (build) => ({
    getServices: build.query<PaginatedResponse<Service>, ServicesQuery>({
      query: (params) => ({ url: 'services', params }),
      providesTags: ['Service'],
    }),
    /** For dropdowns: adds the next page while scrolling. */
    getServiceOptions: build.infiniteQuery<PaginatedResponse<Service>, ServiceOptionsQuery, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({ url: 'services', params: { page: pageParam, search: queryArg.search || undefined, is_active: queryArg.is_active } }),
      providesTags: ['Service'],
    }),
    /** The active sub-services of one service, for the lead form. The next page is added while scrolling. */
    getSubServiceOptions: build.infiniteQuery<PaginatedResponse<SubService>, SubServiceOptionsQuery, number>({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({ url: `services/${queryArg.service_id}/sub-services`, params: { page: pageParam, search: queryArg.search || undefined, is_active: true } }),
      providesTags: ['Service'],
    }),
    createService: build.mutation<Service, CreateServiceRequest>({
      query: (body) => ({ url: 'services', method: 'POST', body }),
      transformResponse: (response: ItemResponse<Service>) => response.data,
      invalidatesTags: ['Service'],
    }),
    updateService: build.mutation<Service, UpdateServiceRequest>({
      query: ({ service_id, ...body }) => ({ url: `services/${service_id}`, method: 'PATCH', body }),
      transformResponse: (response: ItemResponse<Service>) => response.data,
      // Leads, deals and loss reasons show the name of their service.
      invalidatesTags: ['Service', 'Lead', 'Deal', 'LossReason'],
    }),
    // Refused while a lead or a loss reason uses the service, so no other list changes.
    deleteService: build.mutation<void, number>({
      query: (serviceId) => ({ url: `services/${serviceId}`, method: 'DELETE' }),
      invalidatesTags: ['Service'],
    }),
  }),
})

export const { useGetServicesQuery, useGetServiceOptionsInfiniteQuery, useGetSubServiceOptionsInfiniteQuery, useCreateServiceMutation, useUpdateServiceMutation, useDeleteServiceMutation } = serviceApi
