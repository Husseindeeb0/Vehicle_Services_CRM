import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useCheckDueNotificationsMutation, useGetAdminNotificationsQuery, type AdminNotification } from '../../clients/adminNotificationApi'
import { useNewNotifications } from '../../hooks/useNewNotifications'
import SendWhatsAppModal from '../DashboardComponents/WhatsAppComponents/SendWhatsAppModal'
import NewNotificationMessage from './NewNotificationMessage'
import NotificationsPanel from './NotificationsPanel'

const REFRESH_MS = 30_000

/** The bell: how many notifications are unread, the newest of them on click, and a message when a new one arrives. */
export default function NotificationsBell() {
  const [open, setOpen] = useState(false)
  const [messageFor, setMessageFor] = useState<AdminNotification | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const { data, error } = useGetAdminNotificationsQuery({ unread: true }, { pollingInterval: REFRESH_MS })
  const [checkDue] = useCheckDueNotificationsMutation()
  const { arrived, dismiss } = useNewNotifications(data?.data)
  const unreadCount = data?.meta.total ?? 0

  // Once, when the app opens: what became due while it was closed shows now, not at the next scheduled check. If this fails,
  // that check still finds it. Nothing is created twice.
  useEffect(() => {
    void checkDue()
  }, [checkDue])

  useEffect(() => {
    if (!open) {
      return
    }
    const closeOutside = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeWithEscape)

    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeWithEscape)
    }
  }, [open])

  return (
    <>
      <div ref={boxRef} className="sm:relative">
        <button
          type="button"
          aria-label={`Notifications: ${unreadCount} unread`}
          aria-expanded={open}
          title="Notifications"
          onClick={() => {
            setOpen(!open)
            dismiss()
          }}
          className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Bell size={18} strokeWidth={2} />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[17px] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] leading-none font-bold text-white">{unreadCount}</span>
          )}
        </button>

        {open && (
          <NotificationsPanel
            data={data}
            error={error}
            onClose={() => setOpen(false)}
            onWhatsApp={(notification) => {
              setMessageFor(notification)
              setOpen(false)
            }}
          />
        )}
        {!open && arrived.length > 0 && (
          <NewNotificationMessage
            notifications={arrived}
            onOpen={() => {
              setOpen(true)
              dismiss()
            }}
            onClose={dismiss}
          />
        )}
      </div>

      <SendWhatsAppModal open={messageFor !== null} onClose={() => setMessageFor(null)} client={messageFor?.client} leadId={messageFor?.deal?.lead_id} />
    </>
  )
}
