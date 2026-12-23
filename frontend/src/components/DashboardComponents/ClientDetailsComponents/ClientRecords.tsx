import { useState } from 'react'
import { Car, Clock, MessageCircle, Plus } from 'lucide-react'
import type { Client } from '../../../clients/clientApi'
import Button from '../../common/Button'
import Tabs from '../../common/Tabs'
import ReminderFormModal from '../RemindersComponents/ReminderFormModal'
import ClientMessages from './ClientMessages'
import ClientReminders from './ClientReminders'
import VehicleFormModal from './VehicleFormModal'
import VehiclesTable from './VehiclesTable'

type RecordsTab = 'vehicles' | 'reminders' | 'messages'

/** The client's vehicles, reminders and messages. Each list loads when its tab is opened; the numbers come with the client. */
export default function ClientRecords({ client, onWhatsApp }: { client: Client; onWhatsApp: () => void }) {
  const [tab, setTab] = useState<RecordsTab>('vehicles')
  const [addOpen, setAddOpen] = useState(false)
  const closeAdd = () => setAddOpen(false)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3.5">
        <Tabs
          label="Client records"
          items={[
            { value: 'vehicles', label: 'Vehicles', icon: Car, count: client.vehicles_count },
            { value: 'reminders', label: 'Reminders', icon: Clock, count: client.reminders_count },
            { value: 'messages', label: 'WhatsApp Messages', icon: MessageCircle, count: client.whatsapp_messages_count },
          ]}
          value={tab}
          onChange={setTab}
        />
        {tab !== 'messages' && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={16} /> {tab === 'vehicles' ? 'Add Vehicle' : 'Add Reminder'}
          </Button>
        )}
        {tab === 'messages' && !client.archived_at && (
          <Button variant="success" onClick={onWhatsApp}>
            <Plus size={16} /> Send WhatsApp
          </Button>
        )}
      </div>

      {tab === 'vehicles' && <VehiclesTable clientId={client.client_id} />}
      {tab === 'reminders' && <ClientReminders clientId={client.client_id} />}
      {tab === 'messages' && <ClientMessages clientId={client.client_id} />}

      <VehicleFormModal open={addOpen && tab === 'vehicles'} clientId={client.client_id} vehicle={null} onClose={closeAdd} />
      <ReminderFormModal open={addOpen && tab === 'reminders'} reminder={null} client={client} onClose={closeAdd} />
    </>
  )
}
