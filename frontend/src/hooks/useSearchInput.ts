import { useEffect, useState } from 'react'

const SEARCH_DELAY_MS = 400

/** A search field whose text is used only after typing stops, so not every letter sends a request. */
export function useSearchInput(onSearch?: () => void) {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const text = searchInput.trim()
    if (text === search) {
      return
    }
    const timer = window.setTimeout(() => {
      setSearch(text)
      onSearch?.()
    }, SEARCH_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [searchInput, search, onSearch])

  return { searchInput, setSearchInput, search }
}
