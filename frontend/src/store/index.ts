import { configureStore } from '@reduxjs/toolkit'
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react'

/** Laravel Sanctum keeps the login in a cookie and checks the XSRF-TOKEN cookie on every change. */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  credentials: 'include',
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json')
    const xsrfToken = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
      ?.split('=')[1]
    if (xsrfToken) {
      headers.set('X-XSRF-TOKEN', decodeURIComponent(xsrfToken))
    }

    return headers
  },
})

/** The one place that handles an ended session: any 401 sends the admin to the login page. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, apiContext, extraOptions) => {
  const result = await rawBaseQuery(args, apiContext, extraOptions)
  if (result.error?.status === 401 && window.location.pathname !== '/login') {
    window.location.assign('/login')
  }

  return result
}

/** The one API object. Each file in clients/ adds one controller's endpoints to it. */
export const api = createApi({
  baseQuery,
  tagTypes: [
    'Auth',
    'Client',
    'Vehicle',
    'Status',
    'Service',
    'SubService',
    'LossReason',
    'MessageTemplate',
    'WhatsAppMessage',
    'Lead',
    'Deal',
    'Reminder',
    'AdminNotification',
  ],
  endpoints: () => ({}),
})

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
})

/** The message to show for a failed request (what unwrap() throws). */
export function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const { status, data } = error as FetchBaseQueryError
    if (status === 'FETCH_ERROR') {
      return 'Could not connect to the server.'
    }
    const message = (data as { message?: string } | undefined)?.message
    if (message) {
      return message
    }
  }

  return 'Something went wrong. Please try again.'
}
