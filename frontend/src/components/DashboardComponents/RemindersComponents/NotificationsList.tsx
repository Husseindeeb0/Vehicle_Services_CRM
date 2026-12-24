import { useState } from 'react'
import { useGetAdminNotificationsQuery, type AdminNotification } from '../../../clients/adminNotificationApi'
import PagedList from '../../common/PagedList'
import SendWhatsAppModal from '../WhatsAppComponents/SendWhatsAppModal'
import NotificationCard from './NotificationCard'

const REFRESH_MS = 30_000

export default function NotificationsList() {
  const [page, setPage] = useState(1)
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [messageFor, setMessageFor] = useState<AdminNotification | null>(null)
  const { data, error, isFetching } = useGetAdminNotificationsQuery({ page, unread: onlyUnread || undefined }, { pollingInterval: REFRESH_MS })

  return (
    <section aria-label="Notifications">
      <label className="mb-5 inline-flex cursor-pointer items-center gap-2 text-sm font-medium select-none">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={onlyUnread}
          onChange={(event) => {
            setOnlyUnread(event.target.checked)
            setPage(1)
          }}
        />
        Show Unread Only
      </label>

      <PagedList
        data={data}
        error={error}
        isFetching={isFetching}
        onPageChange={setPage}
        emptyText={onlyUnread ? 'You are all caught up! No unread notifications.' : 'No notifications yet.'}
        layout="cards"
      >
        {(notifications) => notifications.map((item) => <NotificationCard key={item.admin_notification_id} notification={item} onWhatsApp={() => setMessageFor(item)} />)}
      </PagedList>

      <SendWhatsAppModal
        open={messageFor !== null}
        onClose={() => setMessageFor(null)}
        client={messageFor?.client}
        // An expiring deal is already chosen. For a follow-up or reminder, the admin chooses what it is about.
        leadId={messageFor?.deal?.lead_id}
      />
    </section>
  )
}
