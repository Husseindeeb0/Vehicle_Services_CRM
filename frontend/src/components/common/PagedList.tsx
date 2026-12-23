import { useEffect, type ReactNode } from 'react'
import { getErrorMessage } from '../../store'
import type { PaginatedResponse } from '../../types/sharedTypes'
import ListMessage from './ListMessage'
import Loader from './Loader'
import Pagination from './Pagination'

interface PagedListProps<T> {
  /** What the list's query returned. */
  data: PaginatedResponse<T> | undefined
  error: unknown
  isFetching: boolean
  onPageChange: (page: number) => void
  emptyText: string
  /** "table": one box around the rows. "cards": every item is its own box. */
  layout?: 'table' | 'cards'
  children: (items: T[]) => ReactNode
}

/** Around every paginated list: loading, error and empty, then the items with the page buttons below. */
export default function PagedList<T>({ data, error, isFetching, onPageChange, emptyText, layout = 'table', children }: PagedListProps<T>) {
  const meta = data?.meta

  // Deleting the last item of the last page leaves an empty page: go back to the last one that exists.
  useEffect(() => {
    if (meta && meta.current_page > meta.last_page) {
      onPageChange(meta.last_page)
    }
  }, [meta, onPageChange])

  if (error) {
    return <ListMessage isError>{getErrorMessage(error)}</ListMessage>
  }
  if (!data) {
    return <Loader />
  }
  if (data.data.length === 0) {
    return <ListMessage>{emptyText}</ListMessage>
  }

  // The old items stay visible, dimmed, while the next page loads.
  const dimmed = `transition-opacity ${isFetching ? 'opacity-60' : ''}`

  return layout === 'table' ? (
    <div className="rounded-xl border border-line bg-surface shadow-sm">
      <div className={`overflow-x-auto rounded-xl ${dimmed}`}>{children(data.data)}</div>
      <Pagination meta={data.meta} onPageChange={onPageChange} />
    </div>
  ) : (
    <div>
      <div className={`flex flex-col gap-3 ${dimmed}`}>{children(data.data)}</div>
      <Pagination meta={data.meta} onPageChange={onPageChange} />
    </div>
  )
}
