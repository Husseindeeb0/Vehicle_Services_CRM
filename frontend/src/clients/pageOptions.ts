import type { PaginatedResponse } from '../types/sharedTypes'

/** For the lists of dropdowns: start with the first page, and ask for the next one while there is one. */
export const pageOptions = {
  initialPageParam: 1,
  getNextPageParam: ({ meta }: PaginatedResponse<unknown>) => (meta.current_page < meta.last_page ? meta.current_page + 1 : undefined),
}
