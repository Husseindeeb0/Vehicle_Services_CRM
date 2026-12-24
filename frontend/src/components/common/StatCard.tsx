interface StatCardProps {
  label: string
  /** undefined while it loads. */
  value: number | string | undefined
  valueClassName?: string
}

/** One number at the top of a page. */
export default function StatCard({ label, value, valueClassName = 'text-ink' }: StatCardProps) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface px-4.5 py-4 shadow-sm">
      <span className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>
      <span className={`text-2xl font-bold ${valueClassName}`}>{value ?? '—'}</span>
    </div>
  )
}
