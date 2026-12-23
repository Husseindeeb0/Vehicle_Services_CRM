import type { Status } from '../../../types/statusTypes'

/** The color is a dot next to the name, so the name is readable with every color. */
export default function StatusBadge({ status }: { status: Pick<Status, 'name' | 'color'> }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm font-medium">
      <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-slate-300" style={{ backgroundColor: status.color ?? undefined }} />
      {status.name}
    </span>
  )
}
