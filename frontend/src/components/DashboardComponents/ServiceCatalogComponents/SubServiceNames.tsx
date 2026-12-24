import type { SubService } from '../../../types/serviceTypes'

/** More would make the row grow without a limit. */
const MAX_SHOWN = 2

/** The first sub-services of one row of the table, and how many more there are. The edit window shows them all. */
export default function SubServiceNames({ subServices }: { subServices: SubService[] }) {
  if (subServices.length === 0) {
    return <span className="text-muted">—</span>
  }
  const hidden = subServices.slice(MAX_SHOWN)

  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      {subServices.slice(0, MAX_SHOWN).map((subService) => (
        <li
          key={subService.sub_service_id}
          title={subService.name}
          className={`max-w-48 truncate rounded-full border border-line px-2.5 py-0.5 ${subService.is_active ? '' : 'bg-page text-muted'}`}
        >
          {subService.name}
          {!subService.is_active && ' (inactive)'}
        </li>
      ))}
      {hidden.length > 0 && (
        <li title={hidden.map((subService) => subService.name).join(', ')} className="whitespace-nowrap text-muted">
          … {hidden.length} more
        </li>
      )}
    </ul>
  )
}
