import { Pencil, Star, Trash } from 'lucide-react'
import { useGetStatusesQuery, useUpdateStatusMutation } from '../../../clients/statusApi'
import { getErrorMessage } from '../../../store'
import type { Status, StatusType } from '../../../types/statusTypes'
import { showError, showSuccess } from '../../../helpers/alerts'
import IconButton from '../../common/IconButton'
import ListMessage from '../../common/ListMessage'
import Loader from '../../common/Loader'
import Table from '../../common/Table'
import StatusBadge from './StatusBadge'

interface StatusesTableProps {
  type: StatusType
  onEdit: (status: Status) => void
  onDelete: (status: Status) => void
}

/** A short list, so without pages or search. */
export default function StatusesTable({ type, onEdit, onDelete }: StatusesTableProps) {
  // currentData, not data: after changing the type, the statuses of the previous one must not stay on screen.
  const { currentData: statuses, error } = useGetStatusesQuery(type)
  const [updateStatus, { isLoading: isUpdating }] = useUpdateStatusMutation()

  const handleMakeDefault = async (status: Status) => {
    try {
      await updateStatus({ status_id: status.status_id, is_default: true }).unwrap()
      showSuccess(`"${status.name}" is now the default for new ${type}s`)
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  if (error) {
    return <ListMessage isError>{getErrorMessage(error)}</ListMessage>
  }
  if (!statuses) {
    return <Loader />
  }
  if (statuses.length === 0) {
    return <ListMessage>No statuses yet.</ListMessage>
  }

  return (
    <section aria-label="Statuses">
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
        <Table columns={['Status', 'Kind', 'Actions']}>
          {statuses.map((status) => {
            const isSystem = status.system_key !== null

            return (
              <tr key={status.status_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <StatusBadge status={status} />
                </td>
                <td className="px-4 py-3 text-muted">{isSystem ? 'System' : status.is_default ? 'Default' : 'Custom'}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {/* The backend refuses these for system statuses and the default, so they are not offered. */}
                  {!isSystem && !status.is_default && (
                    <>
                      <IconButton label={`Make ${status.name} the default`} disabled={isUpdating} onClick={() => handleMakeDefault(status)}>
                        <Star size={18} />
                      </IconButton>
                      <IconButton label={`Delete ${status.name}`} className="hover:text-danger" onClick={() => onDelete(status)}>
                        <Trash size={18} />
                      </IconButton>
                    </>
                  )}
                  <IconButton label={`Edit ${status.name}`} onClick={() => onEdit(status)}>
                    <Pencil size={18} />
                  </IconButton>
                </td>
              </tr>
            )
          })}
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted">
        Every new {type} starts with the default status. System statuses can only be renamed and recolored, because the system relies on them.
      </p>
    </section>
  )
}
