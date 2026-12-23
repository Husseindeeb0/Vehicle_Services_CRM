import { Ban, Check } from 'lucide-react'

const PALETTE = [
  { name: 'Green', value: '#22C55E' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Yellow', value: '#F59E0B' },
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Gray', value: '#6B7280' },
]

interface StatusColorFieldProps {
  /** '' = no color. */
  value: string
  onChange: (color: string) => void
}

/** Ready colors, the browser's color picker for any other, or none. */
export default function StatusColorField({ value, onChange }: StatusColorFieldProps) {
  const isCustom = value !== '' && !PALETTE.some((color) => color.value === value.toUpperCase())
  const swatch = 'inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

  return (
    <fieldset className="mb-4">
      <legend className="mb-1 text-sm font-medium">Color (optional)</legend>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="No color" title="No color" aria-pressed={value === ''} onClick={() => onChange('')} className={`${swatch} ${value === '' ? 'text-ink ring-2 ring-primary' : 'text-muted'}`}>
          <Ban size={16} />
        </button>
        {PALETTE.map((color) => {
          const isChosen = color.value === value.toUpperCase()

          return (
            <button
              key={color.value}
              type="button"
              aria-label={color.name}
              title={color.name}
              aria-pressed={isChosen}
              onClick={() => onChange(color.value)}
              className={`${swatch} text-white ${isChosen ? 'ring-2 ring-primary ring-offset-2' : ''}`}
              style={{ backgroundColor: color.value }}
            >
              {isChosen && <Check size={16} />}
            </button>
          )
        })}
        <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1 text-sm ${isCustom ? 'border-primary' : 'border-line text-muted'}`}>
          {/* The picker needs a color to start from, also when none is chosen. */}
          <input type="color" value={value || '#3B82F6'} onChange={(event) => onChange(event.target.value.toUpperCase())} className="size-6 cursor-pointer" />
          Other
        </label>
      </div>
    </fieldset>
  )
}
