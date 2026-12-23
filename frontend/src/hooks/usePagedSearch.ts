import { useEffect, useState } from 'react'

const SEARCH_DELAY_MS = 400

/** The page and search of a table. The search starts after typing stops, and always from the first page. */
export function usePagedSearch() {
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const text = searchInput.trim()
    if (text === search) {
      return
    }
    const timer = window.setTimeout(() => {
      setSearch(text)
      setPage(1)
    }, SEARCH_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [searchInput, search])

  return { page, setPage, searchInput, setSearchInput, search }
}
