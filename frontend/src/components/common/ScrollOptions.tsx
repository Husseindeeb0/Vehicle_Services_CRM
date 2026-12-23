import type { UIEvent } from 'react'
import { getErrorMessage } from '../../store'
import type { PaginatedResponse } from '../../types/sharedTypes'
import Input from './Input'
import Loader from './Loader'

/** How close to the end, in pixels, the next page starts loading. */
const LOAD_MORE_DISTANCE = 60

interface ScrollOptionsProps<T> {
  /** The answer of an infinite query. */
  query: {
    data?: { pages: PaginatedResponse<T>[] }
    error?: unknown
    isFetching: boolean
    hasNextPage: boolean
    fetchNextPage: () => unknown
  }
  searchInput: string
  onSearchChange: (text: string) => void
  getKey: (item: T) => number
  getText: (item: T) => string
  /** A first option that chooses nothing, such as "All clients". */
  noneText?: string
  emptyText: string
  onSelect: (item: T | null) => void
}

/** The menu of a ScrollSelect: a search, and a list that loads the next page while scrolling. */
export default function ScrollOptions<T>({ query, searchInput, onSearchChange, getKey, getText, noneText, emptyText, onSelect }: ScrollOptionsProps<T>) {
  const { data, error, isFetching, hasNextPage, fetchNextPage } = query
  const items = data?.pages.flatMap((page) => page.data) ?? []
  const optionClass = 'block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-page focus-visible:bg-page focus-visible:outline-none'

  const handleScroll = (event: UIEvent<HTMLElement>) => {
    const list = event.currentTarget
    if (hasNextPage && !isFetching && list.scrollHeight - list.scrollTop - list.clientHeight < LOAD_MORE_DISTANCE) {
      void fetchNextPage()
    }
  }

  return (
    <>
      <div className="border-b border-line p-2">
        <Input
          type="search"
          autoFocus
          aria-label="Search"
          placeholder="Search..."
          value={searchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          // Enter in the search must not send the form around it.
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        />
      </div>
      <div className="max-h-52 overflow-y-auto py-1" onScroll={handleScroll}>
        {noneText && (
          <button type="button" className={`${optionClass} text-muted`} onClick={() => onSelect(null)}>
            {noneText}
          </button>
        )}
        {items.map((item) => (
          <button key={getKey(item)} type="button" className={optionClass} onClick={() => onSelect(item)}>
            {getText(item)}
          </button>
        ))}
        {error !== undefined && (
          <p role="alert" className="px-3 py-2 text-sm text-danger">
            {getErrorMessage(error)}
          </p>
        )}
        {isFetching && <Loader layout="small" />}
        {!isFetching && error === undefined && items.length === 0 && <p className="px-3 py-2 text-sm text-muted">{searchInput ? 'Nothing found.' : emptyText}</p>}
      </div>
    </>
  )
}
