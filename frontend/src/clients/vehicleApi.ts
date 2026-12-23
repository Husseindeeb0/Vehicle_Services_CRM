import { api } from '../store'
import type { PageQuery, PaginatedResponse } from '../types/sharedTypes'
import type { Vehicle } from './clientApi'

export interface StoreVehiclePayload {
  client_id: number
  plate_code?: string | null
  plate_number: string
  make?: string | null
  model?: string | null
  year?: number | null
  color?: string | null
  notes?: string | null
}

export type UpdateVehiclePayload = Partial<StoreVehiclePayload> & { vehicle_id: number }

export const vehicleApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getVehicles: builder.query<PaginatedResponse<Vehicle>, PageQuery & { client_id?: number }>({
      query: (params) => ({ url: '/vehicles', params }),
      providesTags: ['Vehicle'],
    }),

    createVehicle: builder.mutation<{ message: string; data: Vehicle }, StoreVehiclePayload>({
      query: (body) => ({
        url: '/vehicles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Vehicle', 'Client'],
    }),

    updateVehicle: builder.mutation<{ message: string; data: Vehicle }, UpdateVehiclePayload>({
      query: ({ vehicle_id, ...body }) => ({
        url: `/vehicles/${vehicle_id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Vehicle', 'Client'],
    }),

    deleteVehicle: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/vehicles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Vehicle', 'Client'],
    }),
  }),
})

export const {
  useGetVehiclesQuery,
  useCreateVehicleMutation,
  useUpdateVehicleMutation,
  useDeleteVehicleMutation,
} = vehicleApi