import { configureStore } from '@reduxjs/toolkit'
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react'
import { showRateLimit } from '../helpers/alerts'

function getCookie(name: string): string | undefined {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.split('=')[1]
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  credentials: 'include',
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json')
    headers.set('X-Requested-With', 'XMLHttpRequest')

    const xsrfToken = getCookie('XSRF-TOKEN')
    if (xsrfToken) {
      headers.set('X-XSRF-TOKEN', decodeURIComponent(xsrfToken))
    }

    return headers
  },
})

const TAG_TYPES = [
  'Auth',
  'Client',
  'Vehicle',
  'Status',
  'Service',
  'LossReason',
  'MessageTemplate',
  'WhatsAppMessage',
  'Lead',
  'Deal',
  'Reminder',
  'AdminNotification',
] as const

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** The one place that handles CSRF cookies, ended sessions (401 -> /login) and rate limits (429 -> wait). */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  apiContext,
  extraOptions
) => {
  const method =
    typeof args === 'string' ? 'GET' : (args.method ?? 'GET').toUpperCase()

  if (MUTATING_METHODS.has(method) && !getCookie('XSRF-TOKEN')) {
    await fetch('/sanctum/csrf-cookie', { credentials: 'include' })
  }

  const result = await rawBaseQuery(args, apiContext, extraOptions)

  if (result.error?.status === 401 && window.location.pathname !== '/login') {
    window.location.assign('/login')
  }

  if (isRateLimited(result.error)) {
    const { retry_after: waitSeconds } = result.error.data as { retry_after: number }
    void showRateLimit(getErrorMessage(result.error), waitSeconds).then((isTimeOver) => {
      // Loads the lists on the page again, because some of them may have been refused.
      if (isTimeOver) {
        apiContext.dispatch(api.util.invalidateTags([...TAG_TYPES]))
      }
    })
  }

  return result
}

/** The one API object. Each file in clients/ adds one controller's endpoints to it. */
export const api = createApi({
  baseQuery,
  tagTypes: TAG_TYPES,
  endpoints: () => ({}),
})

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
})

/** The server refused, because too many requests were sent. */
export function isRateLimited(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 429
}

/** The message to show for a failed request (what unwrap() throws). */
export function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const { status, data } = error as FetchBaseQueryError
    if (status === 'FETCH_ERROR') {
      return 'Could not connect to the server.'
    }
    const payload = data as { message?: string; errors?: Record<string, string[]> } | undefined
    if (payload?.errors) {
      const firstFieldErrors = Object.values(payload.errors)[0]
      if (Array.isArray(firstFieldErrors) && firstFieldErrors[0]) {
        return firstFieldErrors[0]
      }
    }
    if (payload?.message) {
      return payload.message
    }
  }

  return 'Something went wrong. Please try again.'
}

/** Extract field-level validation errors from a Laravel 422 response. */
export function getValidationErrors(error: unknown): Record<string, string> {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: { errors?: Record<string, string[]> } }).data
    if (data?.errors && typeof data.errors === 'object') {
      const mapped: Record<string, string> = {}
      for (const [field, messages] of Object.entries(data.errors)) {
        if (Array.isArray(messages) && messages[0]) {
          mapped[field] = messages[0]
        }
      }
      return mapped
    }
  }
  return {}
}
