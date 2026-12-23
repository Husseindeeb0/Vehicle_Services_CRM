import { useGetMessageTemplatesQuery } from '../../../clients/messageTemplateApi'
import { useGetWhatsAppMessagesQuery } from '../../../clients/whatsappMessageApi'
import StatCard from '../../common/StatCard'

/** The totals come from the backend: a page of a list knows only its own 10 items. */
export default function TemplateStats() {
  const templates = useGetMessageTemplatesQuery({ page: 1 }).data?.meta.total
  const active = useGetMessageTemplatesQuery({ page: 1, is_active: true }).data?.meta.total
  const messages = useGetWhatsAppMessagesQuery({ page: 1 }).data?.meta.total

  return (
    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label="Total Templates" value={templates} />
      <StatCard label="Active Templates" value={active} />
      <StatCard label="Messages Logged" value={messages} />
    </div>
  )
}
