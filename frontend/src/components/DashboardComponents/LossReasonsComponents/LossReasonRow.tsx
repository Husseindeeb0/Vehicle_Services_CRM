import { Pencil, Power, PowerOff, Trash } from 'lucide-react'
import { useDeleteLossReasonMutation, useUpdateLossReasonMutation } from '../../../clients/lossReasonApi'
import { confirmDelete, showError, showSuccess } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { LossReason } from '../../../types/lossReasonTypes'
import ActiveBadge from '../../common/ActiveBadge'
import Badge from '../../common/Badge'
import IconButton from '../../common/IconButton'

export default function LossReasonRow({ lossReason, onEdit }: { lossReason: LossReason; onEdit: () => void }) {
  const [updateLossReason, { isLoading: isUpdating }] = useUpdateLossReasonMutation()
  const [deleteLossReason] = useDeleteLossReasonMutation()
  const { loss_reason_id, name, is_active } = lossReason

  const handleToggle = async () => {
    try {
      await updateLossReason({ loss_reason_id, is_active: !is_active }).unwrap()
      showSuccess(is_active ? `"${name}" is inactive: newly lost leads cannot choose it` : `"${name}" is active again`)
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const handleDelete = async () => {
    if (!(await confirmDelete(`"${name}" will be permanently deleted.`))) {
      return
    }

    try {
      await deleteLossReason(loss_reason_id).unwrap()
      showSuccess('Loss reason deleted')
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-slate-50">
      <td className="max-w-96 min-w-48 px-4 py-3 font-medium break-words">{name}</td>
      <td className="px-4 py-3">
        <Badge tone={lossReason.service_name === null ? 'gray' : 'blue'}>{lossReason.service_name ?? 'All services'}</Badge>
      </td>
      <td className="px-4 py-3">
        <ActiveBadge isActive={is_active} />
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <IconButton label={`${is_active ? 'Deactivate' : 'Activate'} ${name}`} disabled={isUpdating} onClick={handleToggle}>
          {is_active ? <PowerOff size={18} /> : <Power size={18} />}
        </IconButton>
        <IconButton label={`Delete ${name}`} className="hover:text-danger" onClick={handleDelete}>
          <Trash size={18} />
        </IconButton>
        <IconButton label={`Edit ${name}`} onClick={onEdit}>
          <Pencil size={18} />
        </IconButton>
      </td>
    </tr>
  )
}
