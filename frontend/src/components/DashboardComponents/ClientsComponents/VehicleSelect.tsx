import type { Vehicle } from '../../../clients/clientApi'
import { useGetVehicleOptionsInfiniteQuery } from '../../../clients/vehicleApi'
import { formatPlate } from '../../../helpers/vehicles'
import { useSearchInput } from '../../../hooks/useSearchInput'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

const NO_VEHICLE = 'No vehicle'

interface VehicleSelectProps {
  /** Only this client's vehicles. null = no client yet, so nothing can be chosen. */
  clientId: number | null
  value: Pick<Vehicle, 'plate_code' | 'plate_number'> | null
  onChange: (vehicle: Vehicle | null) => void
}

/** A dropdown of one client's vehicles. The search looks in the plate number. */
export default function VehicleSelect({ clientId, value, onChange }: VehicleSelectProps) {
  const emptyText = clientId === null ? 'Choose a client first' : NO_VEHICLE

  return (
    <ScrollSelect label="Vehicle" text={value ? formatPlate(value) : emptyText} isPlaceholder={!value} disabled={clientId === null}>
      {(close) =>
        clientId !== null && (
          <VehicleOptions
            clientId={clientId}
            onSelect={(vehicle) => {
              onChange(vehicle)
              close()
            }}
          />
        )
      }
    </ScrollSelect>
  )
}

function VehicleOptions({ clientId, onSelect }: { clientId: number; onSelect: (vehicle: Vehicle | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetVehicleOptionsInfiniteQuery({ client_id: clientId, search })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(vehicle) => vehicle.vehicle_id}
      getText={(vehicle) => [formatPlate(vehicle), vehicle.make, vehicle.model].filter(Boolean).join(' · ')}
      noneText={NO_VEHICLE}
      emptyText="This client has no vehicles yet."
      onSelect={onSelect}
    />
  )
}
