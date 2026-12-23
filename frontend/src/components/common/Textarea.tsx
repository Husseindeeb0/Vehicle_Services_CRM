import type { TextareaHTMLAttributes } from 'react'

export default function Textarea({ className = '', rows = 3, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-primary-soft aria-invalid:border-danger ${className}`}
      {...props}
    />
  )
}
