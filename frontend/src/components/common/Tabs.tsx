import type { LucideIcon } from 'lucide-react'

export interface TabItem<T extends string> {
  value: T
  label: string
  icon: LucideIcon
  /** The number next to the name. undefined while it loads. */
  count?: number | string
}

interface TabsProps<T extends string> {
  label: string
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
}

export default function Tabs<T extends string>({ label, items, value, onChange }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
      {items.map((item) => {
        const isActive = item.value === value
        const Icon = item.icon

        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(item.value)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${isActive ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}
          >
            <Icon size={15} />
            <span>{item.label}</span>
            {item.count !== undefined && <span className={`rounded-full px-1.5 py-0.5 text-[11px] ${isActive ? 'bg-white/25 text-white' : 'bg-slate-900/10 text-slate-700'}`}>{item.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
