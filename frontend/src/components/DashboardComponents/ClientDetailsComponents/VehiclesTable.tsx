import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import type { Vehicle } from '../../../clients/clientApi'
import { useDeleteVehicleMutation, useGetVehiclesQuery } from '../../../clients/vehicleApi'
import { formatPlate } from '../../../helpers/vehicles'
import { getErrorMessage } from '../../../store'
import { confirmAction, showError } from '../../../helpers/alerts'
import Button from '../../common/Button'
import PagedList from '../../common/PagedList'
import TableHead from '../../common/TableHead'
import VehicleFormModal from './VehicleFormModal'

export default function VehiclesTable({ clientId }: { clientId: number }) {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const { data, error, isFetching } = useGetVehiclesQuery({ client_id: clientId, page })
  const [deleteVehicle] = useDeleteVehicleMutation()

  const handleDelete = async (vehicle: Vehicle) => {
    const confirmed = await confirmAction({
      title: 'Delete Vehicle',
      message: `Are you sure you want to delete vehicle "${formatPlate(vehicle)}"?`,
      confirmLabel: 'Delete',
    })
    if (!confirmed) {
      return
    }

    try {
      await deleteVehicle(vehicle.vehicle_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <section aria-label="Vehicles">
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No vehicles registered for this client yet.">
        {(vehicles) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Plate', 'Make & Model', 'Year', 'Color', 'Notes', 'Actions']} />
            <tbody>
              {vehicles.map((vehicle) => (
                <tr key={vehicle.vehicle_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-bold whitespace-nowrap">{formatPlate(vehicle)}</td>
                  <td className="px-4 py-3.5">{[vehicle.make, vehicle.model].filter(Boolean).join(' ') || '—'}</td>
                  <td className="px-4 py-3.5">{vehicle.year ?? '—'}</td>
                  <td className="px-4 py-3.5">{vehicle.color || '—'}</td>
                  <td className="px-4 py-3.5">{vehicle.notes || '—'}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="secondary" size="small" onClick={() => setEditing(vehicle)}>
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button variant="dangerSoft" size="small" onClick={() => handleDelete(vehicle)}>
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PagedList>
      <VehicleFormModal open={editing !== null} clientId={clientId} vehicle={editing} onClose={() => setEditing(null)} />
    </section>
  )
}
