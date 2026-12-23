import { useState } from 'react'
import { useGetWhatsAppMessagesQuery } from '../../../clients/whatsappMessageApi'
import PagedList from '../../common/PagedList'
import MessageCard from '../WhatsAppComponents/MessageCard'

export default function ClientMessages({ clientId }: { clientId: number }) {
  const [page, setPage] = useState(1)
  const { data, error, isFetching } = useGetWhatsAppMessagesQuery({ client_id: clientId, page })

  return (
    <section aria-label="WhatsApp messages">
      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No WhatsApp messages logged for this client yet." layout="cards">
        {(messages) => messages.map((message) => <MessageCard key={message.whatsapp_message_id} message={message} showClient={false} />)}
      </PagedList>
    </section>
  )
}
