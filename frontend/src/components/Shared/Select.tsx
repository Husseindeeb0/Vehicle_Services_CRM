import type { SelectHTMLAttributes } from 'react'

/** For short fixed lists. A growing list, such as clients, needs a dropdown that loads while scrolling. */
export default function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-2 focus:outline-primary-soft disabled:opacity-60 ${className}`}
      {...props}
    />
  )
}
