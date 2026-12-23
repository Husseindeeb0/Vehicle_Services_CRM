export interface ItemResponse<T> {
  data: T
}

/** What every paginated list accepts. */
export interface PageQuery {
  page?: number
  search?: string
}

/** Laravel's paginate() answer. */
export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    from: number | null
    to: number | null
  }
}
