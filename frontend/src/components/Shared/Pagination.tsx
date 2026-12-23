import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginatedResponse } from '../../types/sharedTypes'
import IconButton from './IconButton'

interface PaginationProps {
  meta: PaginatedResponse<unknown>['meta']
  onPageChange: (page: number) => void
}

/** The page buttons of every table. Hidden when everything fits on one page. */
export default function Pagination({ meta, onPageChange }: PaginationProps) {
  const { current_page: current, last_page: last, from, to, total } = meta
  if (last <= 1) {
    return null
  }

  // The first page, the last one, and the current one with its neighbors: 1 ... 4 5 6 ... 20
  const pages = [...new Set([1, current - 1, current, current + 1, last])].filter((page) => page >= 1 && page <= last)

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <span className="text-muted">{from === null ? `${total} in total` : `${from}–${to} of ${total}`}</span>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" disabled={current <= 1} onClick={() => onPageChange(current - 1)}>
          <ChevronLeft size={18} />
        </IconButton>
        {pages.map((page, index) => (
          <span key={page} className="flex items-center gap-1">
            {index > 0 && page - pages[index - 1] > 1 && <span className="text-muted">…</span>}
            <button
              type="button"
              aria-label={`Page ${page}`}
              aria-current={page === current ? 'page' : undefined}
              onClick={() => onPageChange(page)}
              className={`size-9 cursor-pointer rounded-lg font-medium focus-visible:outline-2 focus-visible:outline-primary ${page === current ? 'bg-primary text-white' : 'hover:bg-page'}`}
            >
              {page}
            </button>
          </span>
        ))}
        <IconButton label="Next page" disabled={current >= last} onClick={() => onPageChange(current + 1)}>
          <ChevronRight size={18} />
        </IconButton>
      </div>
    </nav>
  )
}
