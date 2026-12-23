import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

interface ScrollSelectProps {
  label: string
  /** The chosen item's name, or what to show when nothing is chosen. */
  text: string
  isPlaceholder?: boolean
  disabled?: boolean
  /** The menu, usually ScrollOptions. It exists only while open, so its list loads only then. */
  children: (close: () => void) => ReactNode
}

/** A dropdown for a growing list, such as clients. For a short fixed list use Select. */
export default function ScrollSelect({ label, text, isPlaceholder = false, disabled = false, children }: ScrollSelectProps) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const button = buttonRef.current
    const closeOutside = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOutside)

    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      button?.focus()
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div
      ref={boxRef}
      className="relative"
      onKeyDown={(event) => {
        // Escape closes only the menu, not the window the dropdown is in.
        if (open && event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label}: ${text}`}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm focus:border-primary focus:outline-2 focus:outline-primary-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={`truncate ${isPlaceholder ? 'text-muted' : 'text-ink'}`}>{text}</span>
        <ChevronDown size={16} className="shrink-0 text-muted" aria-hidden />
      </button>
      {open && <div className="absolute inset-x-0 top-full z-20 mt-1 min-w-56 rounded-lg border border-line bg-surface shadow-lg">{children(close)}</div>}
    </div>
  )
}
