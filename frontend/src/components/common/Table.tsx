import type { ReactNode } from 'react'

/*
 * How the cells react to the width of the table's own box, not of the screen, because the side menu takes a part of it.
 * Below 56rem there is less space between the columns. Below 42rem every row becomes a small card: its cells go under each
 * other, the first and the last take a whole line, and data-label shows what a value is, because the titles are hidden.
 */
const NARROWER = '@max-4xl:[&_td]:px-2.5 @max-4xl:[&_th]:px-2.5'
const AS_CARDS = [
  '@max-2xl:block @max-2xl:[&>thead]:hidden @max-2xl:[&>tbody]:block',
  '@max-2xl:[&>tbody>tr]:flex @max-2xl:[&>tbody>tr]:flex-wrap @max-2xl:[&>tbody>tr]:items-center @max-2xl:[&>tbody>tr]:gap-x-4 @max-2xl:[&>tbody>tr]:gap-y-2 @max-2xl:[&>tbody>tr]:p-4',
  '@max-2xl:[&_td]:max-w-full @max-2xl:[&_td]:min-w-0 @max-2xl:[&_td]:p-0 @max-2xl:[&_td:first-child]:w-full @max-2xl:[&_td:last-child]:w-full',
  '@max-2xl:[&_td[data-label]]:before:mr-1.5 @max-2xl:[&_td[data-label]]:before:text-muted @max-2xl:[&_td[data-label]]:before:content-[attr(data-label)]',
].join(' ')

interface TableProps {
  /** The titles. Keep only what the admin needs at a glance: a table must never need a sideways scrollbar. */
  columns: string[]
  /** The rows, as <tr>. */
  children: ReactNode
}

/** Every table of the site. It has no border of its own: the box around it does. */
export default function Table({ columns, children }: TableProps) {
  return (
    <div className="@container overflow-x-auto">
      <table className={`w-full text-left text-sm ${NARROWER} ${AS_CARDS}`}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} className="border-b border-line bg-slate-50 px-4 py-3 text-xs font-bold tracking-wide whitespace-nowrap text-muted uppercase">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
