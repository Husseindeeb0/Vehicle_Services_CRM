import { useEffect, useSyncExternalStore } from 'react'
import { CircleCheck, CircleHelp, TriangleAlert } from 'lucide-react'
import { getAlert, subscribeToAlerts, type Alert } from '../../helpers/alerts'
import Button from './Button'
import Modal from './Modal'
import RateLimitDialog from './RateLimitDialog'

const SUCCESS_VISIBLE_MS = 3000
const DEFAULT_WAIT_SECONDS = 60

/** Shows what alerts.ts opens. It is in App once, for the whole site. */
export default function AlertDialog() {
  const alert = useSyncExternalStore(subscribeToAlerts, getAlert)

  if (!alert) {
    return null
  }
  if (alert.kind === 'success') {
    return <SuccessMessage alert={alert} />
  }
  if (alert.kind === 'rateLimit') {
    return <RateLimitDialog alert={alert} waitSeconds={alert.waitSeconds ?? DEFAULT_WAIT_SECONDS} />
  }

  const isConfirm = alert.kind === 'confirm'
  const isDanger = alert.isDanger ?? true
  const Icon = isDanger ? TriangleAlert : CircleHelp

  return (
    <Modal open title={alert.title ?? 'Something went wrong'} icon={<Icon size={20} className={`shrink-0 ${isDanger ? 'text-danger' : 'text-primary'}`} aria-hidden />} onClose={() => alert.close(false)}>
      <p className="mb-5 text-sm">{alert.message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => alert.close(false)}>
          {isConfirm ? 'Cancel' : 'Close'}
        </Button>
        {isConfirm && (
          <Button variant={isDanger ? 'danger' : 'primary'} onClick={() => alert.close(true)}>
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
