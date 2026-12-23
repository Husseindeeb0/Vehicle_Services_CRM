import type { SubService } from '../../../types/serviceTypes'

/** The sub-services of one row of the table. */
export default function SubServiceNames({ subServices }: { subServices: SubService[] }) {
  if (subServices.length === 0) {
    return <span className="text-muted">—</span>
  }

  return (
    <ul className="flex flex-wrap gap-1.5">
      {subServices.map((subService) => (
        <li key={subService.sub_service_id} className={`rounded-full border border-line px-2.5 py-0.5 break-words ${subService.is_active ? '' : 'bg-page text-muted'}`}>
          {subService.name}
          {!subService.is_active && ' (inactive)'}
        </li>
      ))}
    </ul>
  )
}
