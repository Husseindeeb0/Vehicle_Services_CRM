import type { ReactNode } from 'react'

interface ListMessageProps {
  isError?: boolean
  children: ReactNode
}

/** What a list shows instead of its rows: loading, an error, or that it is empty. */
export default function ListMessage({ isError = false, children }: ListMessageProps) {
  return (
    <p role={isError ? 'alert' : undefined} className={`rounded-xl border border-line bg-surface p-6 text-sm ${isError ? 'text-danger' : 'text-muted'}`}>
      {children}
    </p>
  )
}
