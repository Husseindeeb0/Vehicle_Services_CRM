import type { TooltipContentProps } from 'recharts'
import { formatPeriod, type ChartBar, type ChartPart } from '../../../helpers/servicesChart'

interface ServicesChartTooltipProps extends Partial<TooltipContentProps> {
  parts: ChartPart[]
  formatValue: (value: number) => string
}

/** The numbers of the bar under the mouse: every service that has one, the biggest first, and their total. */
export default function ServicesChartTooltip({ parts, formatValue, active, payload }: ServicesChartTooltipProps) {
  const bar = payload?.[0]?.payload as ChartBar | undefined
  if (!active || !bar) {
    return null
  }

  const values = parts
    .map((part) => ({ ...part, value: Number(bar[part.key]) }))
    .filter((part) => part.value > 0)
    .sort((a, b) => b.value - a.value)
  const total = values.reduce((sum, part) => sum + part.value, 0)

  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface p-3 text-sm shadow-lg">
      <p className="mb-2 font-semibold">{formatPeriod(bar.period)}</p>
      {values.map((part) => (
        <p key={part.key} className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: part.color }} aria-hidden />
          <span className="text-muted">{part.name}</span>
          <span className="ml-auto pl-4 font-medium">{formatValue(part.value)}</span>
        </p>
      ))}
      {/* With one service its own line already says it. */}
      {values.length !== 1 && (
        <p className="mt-2 flex justify-between border-t border-line pt-2 font-semibold">
          <span>Total</span>
          <span>{formatValue(total)}</span>
        </p>
      )}
    </div>
  )
}
