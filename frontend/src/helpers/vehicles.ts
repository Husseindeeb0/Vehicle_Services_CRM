import type { Vehicle } from '../clients/clientApi'

/** Such as "B 123456". */
export function formatPlate(vehicle: Pick<Vehicle, 'plate_code' | 'plate_number'>): string {
  return [vehicle.plate_code, vehicle.plate_number].filter(Boolean).join(' ')
}
