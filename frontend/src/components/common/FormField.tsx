import type { ReactNode } from 'react'

interface FormFieldProps {
  label: string
  error?: string
  /** True for a field with several controls, such as a dropdown with a search: a label can only belong to one. */
  isGroup?: boolean
  children: ReactNode
}

/** The label wraps the field, so clicking it focuses the field without an id. */
export default function FormField({ label, error, isGroup = false, children }: FormFieldProps) {
  const content = (
    <>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-sm text-danger">
          {error}
        </span>
      )}
    </>
  )

  return isGroup ? (
    <div role="group" aria-label={label} className="mb-4">
      {content}
    </div>
  ) : (
    <label className="mb-4 block">{content}</label>
  )
}
