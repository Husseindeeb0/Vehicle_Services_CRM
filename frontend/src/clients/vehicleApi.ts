import { api } from '../store'
import type { PaginatedResponse } from '../types/sharedTypes'
import type { Vehicle } from './clientApi'
import { pageOptions } from './pageOptions'

/** Vehicles are added, edited and removed inside the client's form (clientApi). */
export const vehicleApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // The vehicles of one client for the dropdown: the next page is added while scrolling.
    getVehicleOptions: builder.infiniteQuery<
      PaginatedResponse<Vehicle>,
      { client_id: number; search: string },
      number
    >({
      infiniteQueryOptions: pageOptions,
      query: ({ queryArg, pageParam }) => ({
        url: '/vehicles',
        params: {
          client_id: queryArg.client_id,
          search: queryArg.search || undefined,
          page: pageParam,
        },
      }),
      providesTags: ['Vehicle'],
    }),
  }),
})

export const { useGetVehicleOptionsInfiniteQuery } = vehicleApi
