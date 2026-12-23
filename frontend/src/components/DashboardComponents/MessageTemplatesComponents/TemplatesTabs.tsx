import { MessageCircle, MessageSquare } from 'lucide-react'
import { useGetMessageTemplatesQuery } from '../../../clients/messageTemplateApi'
import { useGetWhatsAppMessagesQuery } from '../../../clients/whatsappMessageApi'
import Tabs from '../../common/Tabs'

export type TemplatesTab = 'templates' | 'messages'

export default function TemplatesTabs({ value, onChange }: { value: TemplatesTab; onChange: (tab: TemplatesTab) => void }) {
  // The same requests as the lists' first pages.
  const templates = useGetMessageTemplatesQuery({ page: 1 }).data?.meta.total
  const messages = useGetWhatsAppMessagesQuery({ page: 1 }).data?.meta.total

  return (
    <Tabs
      label="Templates or sent messages"
      items={[
        { value: 'templates', label: 'Message Templates', icon: MessageSquare, count: templates },
        { value: 'messages', label: 'Sent Messages Log', icon: MessageCircle, count: messages },
      ]}
      value={value}
      onChange={onChange}
    />
  )
}
