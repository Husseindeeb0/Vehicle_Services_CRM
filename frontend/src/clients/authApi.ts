import { api } from '../store'

export interface AdminUser {
  admin_id: number
  id?: number
  name: string
  email: string
  created_at?: string
  updated_at?: string
  [key: string]: unknown
}

export interface LoginRequest {
  email: string
  password: string
}

export interface UpdateProfilePayload {
  name: string
  email: string
}

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

export interface LoginResponse {
  message?: string
  data?: {
    admin?: AdminUser
  }
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth'],
    }),

    me: builder.query<AdminUser | { data?: AdminUser; admin?: AdminUser; user?: AdminUser }, void>({
      query: () => ({
        url: '/auth/me',
        method: 'GET',
      }),
      providesTags: ['Auth'],
    }),

    updateProfile: builder.mutation<{ message: string; data: AdminUser }, UpdateProfilePayload>({
      query: (body) => ({
        url: '/auth/profile',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Auth'],
    }),

    changePassword: builder.mutation<{ message: string }, ChangePasswordPayload>({
      query: (body) => ({
        url: '/auth/password',
        method: 'PATCH',
        body,
      }),
    }),

    logout: builder.mutation<{ message?: string }, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),
  }),
})

export function extractCurrentAdmin(
  meData: AdminUser | { data?: AdminUser; admin?: AdminUser; user?: AdminUser } | undefined
): AdminUser | null {
  if (!meData || typeof meData !== 'object') return null
  if ('admin_id' in meData || 'email' in meData) {
    return meData as AdminUser
  }
  const wrapped = meData as { data?: AdminUser; admin?: AdminUser; user?: AdminUser }
  return wrapped.data ?? wrapped.admin ?? wrapped.user ?? null
}

export const { useLoginMutation, useMeQuery, useUpdateProfileMutation, useChangePasswordMutation, useLogoutMutation } = authApi
