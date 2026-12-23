import { useEffect, useSyncExternalStore } from 'react'
import { CircleCheck, TriangleAlert } from 'lucide-react'
import { getAlert, subscribeToAlerts, type Alert } from '../../helpers/alerts'
import Button from './Button'
import Modal from './Modal'

const SUCCESS_VISIBLE_MS = 3000

/** Shows what alerts.ts opens. It is in App once, for the whole site. */
export default function AlertDialog() {
  const alert = useSyncExternalStore(subscribeToAlerts, getAlert)

  if (!alert) {
    return null
  }
  if (alert.kind === 'success') {
    return <SuccessMessage alert={alert} />
  }

  const isConfirm = alert.kind === 'confirm'

  return (
    <Modal open title={alert.title ?? 'Something went wrong'} icon={<TriangleAlert size={20} className="shrink-0 text-danger" aria-hidden />} onClose={() => alert.close(false)}>
      <p className="mb-5 text-sm">{alert.message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => alert.close(false)}>
          {isConfirm ? 'Cancel' : 'Close'}
        </Button>
        {isConfirm && (
          <Button variant="danger" onClick={() => alert.close(true)}>
            {alert.confirmLabel}
          </Button>
        )}
      </div>
    </Modal>
  )
}

function SuccessMessage({ alert }: { alert: Alert }) {
  useEffect(() => {
    const timer = window.setTimeout(() => alert.close(true), SUCCESS_VISIBLE_MS)

    return () => window.clearTimeout(timer)
  }, [alert])

  return (
    <p role="status" className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-medium shadow-lg">
      <CircleCheck size={18} className="text-success" aria-hidden />
      {alert.message}
    </p>
  )
}
