import { useEffect, useState } from 'react'
import { Hourglass } from 'lucide-react'
import type { Alert } from '../../helpers/alerts'
import Button from './Button'
import Modal from './Modal'

/** Why the server refuses for a moment, with the time left. It closes by itself when the time is over. */
export default function RateLimitDialog({ alert, waitSeconds }: { alert: Alert; waitSeconds: number }) {
  const [secondsLeft, setSecondsLeft] = useState(waitSeconds)

  useEffect(() => {
    // Compared with the clock, because the browser slows the timer down while another tab is open.
    const endsAt = Date.now() + waitSeconds * 1000
    const timer = window.setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000)
      if (left > 0) {
        setSecondsLeft(left)
      } else {
        alert.close(true)
      }
    }, 250)

    return () => window.clearInterval(timer)
  }, [alert, waitSeconds])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  return (
    <Modal open title="Please wait a moment" icon={<Hourglass size={20} className="shrink-0 text-amber-600" aria-hidden />} onClose={() => alert.close(false)}>
      <p className="text-sm">{alert.message}</p>
      <div className="my-5 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-center">
        <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">You can try again in</p>
        <p role="timer" className="mt-1 text-4xl font-bold text-amber-900 tabular-nums">
          {minutes}:{seconds}
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-amber-200" aria-hidden>
          <div className="h-full rounded-full bg-amber-500 transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style={{ width: `${(secondsLeft / waitSeconds) * 100}%` }} />
        </div>
      </div>
      <p className="mb-5 text-sm text-muted">This window closes by itself when the time is over, and the page loads what is missing. What you typed in a form stays.</p>
      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => alert.close(false)}>
          Close
        </Button>
      </div>
    </Modal>
  )
}
