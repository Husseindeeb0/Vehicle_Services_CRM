import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useGetClientQuery } from '../../../clients/clientApi'
import ListMessage from '../../../components/common/ListMessage'
import Loader from '../../../components/common/Loader'
import ClientHeader from '../../../components/DashboardComponents/ClientDetailsComponents/ClientHeader'
import ClientInfo from '../../../components/DashboardComponents/ClientDetailsComponents/ClientInfo'
import ClientRecords from '../../../components/DashboardComponents/ClientDetailsComponents/ClientRecords'
import SendWhatsAppModal from '../../../components/DashboardComponents/WhatsAppComponents/SendWhatsAppModal'
import { getErrorMessage } from '../../../store'

export default function ClientDetailsPage() {
  const clientId = Number(useParams().clientId)
  const isValidId = Number.isInteger(clientId) && clientId > 0
  // currentData, not data: another client's page must not show the previous client while it loads.
  const { currentData, error } = useGetClientQuery(clientId, { skip: !isValidId })
  const client = currentData?.data
  const [whatsAppOpen, setWhatsAppOpen] = useState(false)

  return (
    <>
      <Link to="/clients" className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline">
        <ArrowLeft size={15} /> Back to Clients
      </Link>
      {!isValidId && <ListMessage isError>Invalid client ID.</ListMessage>}
      {isValidId && !client && (error ? <ListMessage isError>{getErrorMessage(error)}</ListMessage> : <Loader layout="page" label="Loading client details..." />)}
      {client && (
        <>
          <ClientHeader client={client} onWhatsApp={() => setWhatsAppOpen(true)} />
          <ClientInfo client={client} />
          {/* The key starts the tabs and pages again for another client. */}
          <ClientRecords key={client.client_id} client={client} onWhatsApp={() => setWhatsAppOpen(true)} />
          <SendWhatsAppModal open={whatsAppOpen} onClose={() => setWhatsAppOpen(false)} client={client} initialPurpose={client.welcome_sent_at ? 'follow_up' : 'welcome'} />
        </>
      )}
    </>
  )
}
