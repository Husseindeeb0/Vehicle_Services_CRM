import type { Vehicle } from '../../../clients/clientApi'
import { formatPlate } from '../../../helpers/vehicles'

/** The first vehicle of a client, and how many more there are. */
export default function VehicleSummary({ vehicles }: { vehicles: Vehicle[] }) {
  if (vehicles.length === 0) {
    return <span className="text-muted">No vehicle</span>
  }
  const [first] = vehicles

  return (
    <>
      <p>{[first.make, first.model].filter(Boolean).join(' ') || 'Vehicle'}</p>
      <p className="text-xs text-muted">
        {formatPlate(first)}
        {vehicles.length > 1 && ` (+${vehicles.length - 1} more)`}
      </p>
    </>
  )
}
