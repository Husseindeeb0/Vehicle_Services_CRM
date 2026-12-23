import { Plus, Undo2, X } from 'lucide-react'
import type { SubServiceForm } from '../../../validators/serviceValidator'
import Button from '../../common/Button'
import IconButton from '../../common/IconButton'
import Input from '../../common/Input'

interface SubServicesFieldProps {
  rows: SubServiceForm[]
  /** Row key => its error. */
  errors: Partial<Record<number, string>>
  onChange: (rows: SubServiceForm[]) => void
}

/** The sub-services inside the service's form. They are saved together with it. */
export default function SubServicesField({ rows, errors, onChange }: SubServicesFieldProps) {
  const updateRow = (key: number, values: Partial<SubServiceForm>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...values } : row)))

  const addRow = () => {
    const key = Math.max(0, ...rows.map((row) => row.key)) + 1
    onChange([...rows, { key, sub_service_id: null, name: '', is_active: true, is_removed: false }])
  }

  const removeRow = (row: SubServiceForm) => {
    if (row.sub_service_id === null) {
      onChange(rows.filter((other) => other.key !== row.key))
    } else {
      updateRow(row.key, { is_removed: true })
    }
  }

  return (
    <fieldset className="mb-4">
      <legend className="mb-1 text-sm font-medium">Sub-services (optional)</legend>
      <p className="mb-2 text-sm text-muted">Such as Compulsory and Comprehensive for Insurance. When a service has active ones, every new lead must choose one.</p>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.key}>
            {row.is_removed ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-page py-0.5 pr-1 pl-3 text-sm text-muted">
                <span>
                  <s>{row.name}</s> will be removed
                </span>
                <IconButton label={`Keep ${row.name}`} onClick={() => updateRow(row.key, { is_removed: false })}>
                  <Undo2 size={18} />
                </IconButton>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  {/* A new empty row is ready to type in. Saved rows never take the focus. */}
                  <Input
                    autoFocus={row.sub_service_id === null && row.name === ''}
                    aria-label="Sub-service name"
                    aria-invalid={Boolean(errors[row.key])}
                    value={row.name}
                    onChange={(event) => updateRow(row.key, { name: event.target.value })}
                  />
                  <label className="flex cursor-pointer items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={row.is_active} onChange={(event) => updateRow(row.key, { is_active: event.target.checked })} className="size-4 accent-primary" />
                    Active
                  </label>
                  <IconButton label={`Remove ${row.name || 'sub-service'}`} className="shrink-0 hover:text-danger" onClick={() => removeRow(row)}>
                    <X size={18} />
                  </IconButton>
                </div>
                {errors[row.key] && (
                  <p role="alert" className="mt-1 text-sm text-danger">
                    {errors[row.key]}
                  </p>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="mt-2" onClick={addRow}>
        <Plus size={16} /> Add sub-service
      </Button>
    </fieldset>
  )
}
