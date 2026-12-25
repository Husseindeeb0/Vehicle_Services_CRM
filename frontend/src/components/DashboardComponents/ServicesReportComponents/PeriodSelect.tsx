import Select from '../../common/Select'

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1).padStart(2, '0'),
  name: new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(2026, index, 1)),
}))
/** This year and the 9 before it. */
const YEARS = Array.from({ length: 10 }, (_, index) => new Date().getFullYear() - index)

interface PeriodSelectProps {
  /** "From" or "To", for screen readers. */
  label: string
  /** 2026-12 */
  value: string
  /** Asks only for the year. */
  onlyYear: boolean
  onChange: (value: string) => void
}

/** A month and a year, or only a year. Two dropdowns, because not every browser has a month picker. */
export default function PeriodSelect({ label, value, onlyYear, onChange }: PeriodSelectProps) {
  const [year, month] = value.split('-')

  return (
    <div className="flex gap-2">
      {!onlyYear && (
        <Select aria-label={`${label} month`} value={month} onChange={(event) => onChange(`${year}-${event.target.value}`)}>
          {MONTHS.map(({ value: number, name }) => (
            <option key={number} value={number}>
              {name}
            </option>
          ))}
        </Select>
      )}
      <Select aria-label={`${label} year`} value={year} onChange={(event) => onChange(`${event.target.value}-${month}`)}>
        {YEARS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
    </div>
  )
}
