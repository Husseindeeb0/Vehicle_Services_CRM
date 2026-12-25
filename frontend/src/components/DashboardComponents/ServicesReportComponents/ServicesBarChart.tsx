import { Bar, BarChart, BarStack, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatAmount } from '../../../helpers/amounts'
import { formatPeriod, type ChartBar, type ChartMeasure, type ChartPart } from '../../../helpers/servicesChart'
import ServicesChartTooltip from './ServicesChartTooltip'

const shortAmount = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })
const TICK = { fill: 'var(--color-slate-500)', fontSize: 12 }

interface ServicesBarChartProps {
  parts: ChartPart[]
  bars: ChartBar[]
  measure: ChartMeasure
}

/** One bar for each period, split into a color for each service. */
export default function ServicesBarChart({ parts, bars, measure }: ServicesBarChartProps) {
  const formatValue = (value: number) => (measure === 'amount' ? formatAmount(String(value)) : String(value))

  return (
    <>
      <ResponsiveContainer width="100%" height={320}>
        {/* The key draws it again for other services: a bar added later would go on top, not in the order of the colors. */}
        <BarChart key={parts.map((part) => part.key).join()} data={bars} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-slate-200)" />
          <XAxis dataKey="period" tickFormatter={formatPeriod} tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--color-slate-300)' }} tickMargin={8} minTickGap={12} />
          <YAxis
            // Half a deal does not exist.
            allowDecimals={measure === 'amount'}
            tickFormatter={(value: number) => (measure === 'amount' ? shortAmount.format(value) : String(value))}
            tick={TICK}
            tickLine={false}
            axisLine={false}
            width={measure === 'amount' ? 56 : 36}
          />
          <Tooltip cursor={{ fill: 'var(--color-slate-100)', stroke: 'none' }} content={<ServicesChartTooltip parts={parts} formatValue={formatValue} />} />
          <BarStack radius={[4, 4, 0, 0]}>
            {parts.map((part) => (
              // The white line is the gap between two colors.
              <Bar key={part.key} dataKey={part.key} name={part.name} fill={part.color} stroke="var(--color-surface)" strokeWidth={1.5} maxBarSize={24} />
            ))}
          </BarStack>
        </BarChart>
      </ResponsiveContainer>

      {parts.length > 1 && (
        <ul aria-label="Colors" className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          {parts.map((part) => (
            <li key={part.key} className="flex items-center gap-2">
              <span className="size-3 rounded-sm" style={{ backgroundColor: part.color }} aria-hidden />
              {part.name}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
