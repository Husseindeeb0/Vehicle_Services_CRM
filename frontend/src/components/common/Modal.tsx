import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useLockPageScroll } from '../../hooks/useLockPageScroll'
import IconButton from './IconButton'

interface ModalProps {
  open: boolean
  title: string
  /** Shown before the title. */
  icon?: ReactNode
  onClose: () => void
  /** "wide" for a window with a table. */
  size?: 'normal' | 'wide'
  children: ReactNode
}

/** Renders its children only while open, so a form inside always starts from the current values. */
export default function Modal({ open, ...props }: ModalProps) {
  return open ? <ModalWindow {...props} /> : null
}

function ModalWindow({ title, icon, onClose, size = 'normal', children }: Omit<ModalProps, 'open'>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useLockPageScroll(true)

  // The browser's own dialog: it keeps the keyboard focus inside, covers the page and closes with Escape.
  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    // The browser focuses the first button, which is Close: Enter would close the window. Start in the content instead.
    contentRef.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()

    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape. React removes the window, so it and the page's state never disagree.
        event.preventDefault()
        onClose()
      }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl open:flex bg-surface text-ink shadow-xl backdrop:bg-slate-900/50 ${size === 'wide' ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-3">
        <h2 id={titleId} className="flex items-center gap-2.5 text-lg font-semibold">
          {icon}
          {title}
        </h2>
        <IconButton label="Close" onClick={onClose}>
          <X size={18} />
        </IconButton>
      </div>
      {/* Only the content scrolls, so the title and the Close button always stay visible. */}
      <div ref={contentRef} className="min-h-0 overflow-y-auto overscroll-contain p-5">
        {children}
      </div>
    </dialog>
  )
}
