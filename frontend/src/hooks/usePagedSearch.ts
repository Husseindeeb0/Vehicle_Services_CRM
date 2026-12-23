import { useCallback, useState } from 'react'
import { useSearchInput } from './useSearchInput'

/** The page and search of a list. A new search always starts from the first page. */
export function usePagedSearch() {
  const [page, setPage] = useState(1)
  const goToFirstPage = useCallback(() => setPage(1), [])

  return { page, setPage, ...useSearchInput(goToFirstPage) }
}
