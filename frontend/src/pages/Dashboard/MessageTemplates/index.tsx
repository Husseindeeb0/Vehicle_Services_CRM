import { useState } from 'react'
import { Plus, Send } from 'lucide-react'
import type { MessagePurpose } from '../../../clients/messageTemplateApi'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import MessagesList from '../../../components/DashboardComponents/MessageTemplatesComponents/MessagesList'
import TemplateFormModal from '../../../components/DashboardComponents/MessageTemplatesComponents/TemplateFormModal'
import TemplatesTable from '../../../components/DashboardComponents/MessageTemplatesComponents/TemplatesTable'
import TemplatesTabs, { type TemplatesTab } from '../../../components/DashboardComponents/MessageTemplatesComponents/TemplatesTabs'
import TemplateStats from '../../../components/DashboardComponents/MessageTemplatesComponents/TemplateStats'
import SendWhatsAppModal from '../../../components/DashboardComponents/WhatsAppComponents/SendWhatsAppModal'

export default function MessageTemplatesPage() {
  const [tab, setTab] = useState<TemplatesTab>('templates')
  // Both tabs use the same filter, and a new template starts with the chosen purpose.
  const [purpose, setPurpose] = useState<MessagePurpose>()
  const [addOpen, setAddOpen] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)

  return (
    <>
      <PageHeader
        title="WhatsApp Templates & Messages"
        description="Manage welcome, follow-up, and reminder templates and review logged WhatsApp messages."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="success" onClick={() => setSendOpen(true)}>
              <Send size={15} /> Send WhatsApp
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={16} /> New Template
            </Button>
          </div>
        }
      />
      <TemplateStats />
      <div className="mb-5">
        <TemplatesTabs value={tab} onChange={setTab} />
      </div>
      {tab === 'templates' ? <TemplatesTable purpose={purpose} onPurposeChange={setPurpose} /> : <MessagesList purpose={purpose} onPurposeChange={setPurpose} />}
      <TemplateFormModal open={addOpen} template={null} initialPurpose={purpose} onClose={() => setAddOpen(false)} />
      <SendWhatsAppModal open={sendOpen} onClose={() => setSendOpen(false)} />
    </>
  )
}
