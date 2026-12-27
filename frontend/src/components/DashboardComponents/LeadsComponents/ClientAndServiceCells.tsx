import { Link } from 'react-router-dom'
import { formatPlate } from '../../../helpers/vehicles'
import type { ClientAndService } from '../../../types/leadTypes'

/** The first two cells of a lead's or deal's row: the client, and the service with its vehicle. */
export default function ClientAndServiceCells({ record }: { record: ClientAndService }) {
  const { client, vehicle, service, sub_service } = record

  return (
    <>
      <td className="max-w-64 px-4 py-3 wrap-break-word">
        <Link to={`/reports/clients?client=${client.client_id}`} className="font-semibold text-blue-600 hover:underline">
          {client.full_name}
        </Link>
        <p className="mt-0.5 text-xs text-muted">{client.phone}</p>
      </td>
      <td className="max-w-64 px-4 py-3 wrap-break-word">
        {service.name}
        {(sub_service || vehicle) && (
          <p className="mt-0.5 text-xs text-muted">
            {sub_service?.name}
            {sub_service && vehicle && ' · '}
            {vehicle && <span className="whitespace-nowrap">{formatPlate(vehicle)}</span>}
          </p>
        )}
      </td>
    </>
  )
}
