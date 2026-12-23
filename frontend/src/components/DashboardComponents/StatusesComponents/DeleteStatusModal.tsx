import { useState } from 'react'
import { useDeleteStatusMutation, useGetStatusesQuery, useGetStatusRecordsQuery } from '../../../clients/statusApi'
import { getErrorMessage } from '../../../store'
import type { Status } from '../../../types/statusTypes'
import { showError, showSuccess } from '../../../helpers/alerts'
import Button from '../../common/Button'
import FormField from '../../common/FormField'
import Loader from '../../common/Loader'
import Modal from '../../common/Modal'
import StatusRecordsTable from './StatusRecordsTable'
import StatusSelect from './StatusSelect'
import { countRecords } from '../../../helpers/statusTypeLabels'

interface DeleteStatusModalProps {
  /** null = closed. */
  status: Status | null
  onClose: () => void
}

/** Deletes a status. When clients, leads or deals still use it, the admin first chooses their new status. */
export default function DeleteStatusModal({ status, onClose }: DeleteStatusModalProps) {
  return (
    <Modal open={status !== null} onClose={onClose} size="wide" title={`Delete "${status?.name}"`}>
      {status && <DeleteStatusBody status={status} onClose={onClose} />}
    </Modal>
  )
}

function DeleteStatusBody({ status, onClose }: { status: Status; onClose: () => void }) {
  // For all records that have no choice of their own.
  const [replacementId, setReplacementId] = useState<number | null>(null)
  // record ID => its own new status. Kept here, so the choices stay when the table changes its page or search.
  const [changes, setChanges] = useState<Record<number, number>>({})
  // The first page without a search: the table below shows the same one, so it is one request.
  const { data: records, error: recordsError } = useGetStatusRecordsQuery({ status_id: status.status_id, page: 1 })
  const { data: statuses, error: statusesError } = useGetStatusesQuery(status.type)
  const [deleteStatus, { isLoading: isDeleting }] = useDeleteStatusMutation()

  const loadingError = recordsError ?? statusesError
  if (loadingError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {getErrorMessage(loadingError)}
      </p>
    )
  }
  if (!records || !statuses) {
    return <Loader layout="small" />
  }

  const total = records.meta.total
  // System statuses cannot be a replacement: a lead becomes won only by converting it, for example.
  const options = statuses.filter((option) => option.system_key === null && option.status_id !== status.status_id)
  const withoutStatus = replacementId === null ? Math.max(0, total - Object.keys(changes).length) : 0

  const handleChange = (recordId: number, statusId: number | null) => {
    const next = { ...changes }
    if (statusId === null) {
      delete next[recordId]
    } else {
      next[recordId] = statusId
    }
    setChanges(next)
  }

  const handleDelete = async () => {
    try {
      await deleteStatus({
        status_id: status.status_id,
        replacement_status_id: replacementId,
        changes: Object.entries(changes).map(([recordId, statusId]) => ({ record_id: Number(recordId), status_id: statusId })),
      }).unwrap()
      showSuccess('Status deleted')
      onClose()
    } catch (error) {
      // The records load again, and some may no longer have this status: the choices start over.
      setChanges({})
      showError(getErrorMessage(error))
    }
  }

  return (
    <>
      {total === 0 ? (
        <p className="mb-5 text-sm">No {status.type} uses this status. It will be permanently deleted.</p>
      ) : (
        <>
          <p className="mb-4 text-sm">
            {countRecords(status.type, total)} {total === 1 ? 'has' : 'have'} this status. Choose a new status first, then it can be deleted.
          </p>
          <FormField label={`New status for all ${status.type}s`}>
            <StatusSelect options={options} value={replacementId} emptyLabel="Choose a status..." onChange={setReplacementId} />
          </FormField>
          <StatusRecordsTable status={status} options={options} replacementId={replacementId} changes={changes} onChange={handleChange} />
        </>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {withoutStatus > 0 && <p className="mr-auto text-sm text-muted">{countRecords(status.type, withoutStatus)} still without a new status</p>}
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" disabled={isDeleting || withoutStatus > 0} onClick={handleDelete}>
          {isDeleting ? 'Deleting...' : total === 0 ? 'Delete' : 'Move and delete'}
        </Button>
      </div>
    </>
  )
}
