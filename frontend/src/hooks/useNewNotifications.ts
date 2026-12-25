import { useEffect, useState } from 'react'
import type { AdminNotification } from '../clients/adminNotificationApi'
import { playNotificationSound } from '../helpers/notificationSound'

const LAST_SEEN_KEY = 'last_seen_notification_id'
const VISIBLE_MS = 15_000

/** Kept in the browser, so a reload does not announce the same notifications again. Null: never looked before. */
function readLastSeenId(): number | null {
  const saved = localStorage.getItem(LAST_SEEN_KEY)

  return saved === null ? null : Number(saved)
}

/** The unread notifications that arrived since the last look, with a sound, until they are closed, read, or 15 seconds have passed. */
export function useNewNotifications(unread: AdminNotification[] | undefined) {
  const [seenId, setSeenId] = useState(readLastSeenId)
  const newestId = unread && Math.max(0, ...unread.map((item) => item.admin_notification_id))

  // The first time in this browser everything is new: the number on the bell is enough.
  if (seenId === null && newestId !== undefined) {
    setSeenId(newestId)
  }

  const arrived = seenId === null ? [] : (unread ?? []).filter((item) => item.admin_notification_id > seenId)
  const hasArrived = arrived.length > 0

  useEffect(() => {
    const lastSeenId = readLastSeenId()
    if (newestId === undefined || (lastSeenId !== null && newestId <= lastSeenId)) {
      return
    }
    localStorage.setItem(LAST_SEEN_KEY, String(newestId))
    if (lastSeenId !== null) {
      playNotificationSound()
    }
  }, [newestId])

  useEffect(() => {
    if (!hasArrived || newestId === undefined) {
      return
    }
    const timer = window.setTimeout(() => setSeenId(newestId), VISIBLE_MS)

    return () => window.clearTimeout(timer)
  }, [hasArrived, newestId])

  const dismiss = () => {
    if (hasArrived && newestId !== undefined) {
      setSeenId(newestId)
    }
  }

  return { arrived, dismiss }
}
