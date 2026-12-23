import { Link } from 'react-router-dom'
import { formatPlate } from '../../../helpers/vehicles'
import type { ClientAndService } from '../../../types/leadTypes'

/** The first three cells of a lead's or deal's row: Client, Vehicle, Service. */
export default function ClientAndServiceCells({ record }: { record: ClientAndService }) {
  const { client, vehicle, service, sub_service } = record

  return (
    <>
      <td className="max-w-72 min-w-40 px-4 py-3 break-words">
        <Link to={`/clients/${client.client_id}`} className="font-semibold text-blue-600 hover:underline">
          {client.full_name}
        </Link>
        <p className="mt-0.5 text-xs text-muted">{client.phone}</p>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">{vehicle ? formatPlate(vehicle) : <span className="text-muted">—</span>}</td>
      <td className="max-w-56 min-w-32 px-4 py-3 break-words">
        {service.name}
        {sub_service && <p className="mt-0.5 text-xs text-muted">{sub_service.name}</p>}
      </td>
    </>
  )
}
