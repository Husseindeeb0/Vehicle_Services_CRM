import { useState } from 'react'
import type { Client } from '../../../clients/clientApi'
import { useGetWhatsAppMessagesQuery } from '../../../clients/whatsappMessageApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import ClientSelect from '../ClientsComponents/ClientSelect'
import MessageCard from '../WhatsAppComponents/MessageCard'

/** The messages the admin confirmed as sent, of all clients. */
export default function MessagesList() {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [client, setClient] = useState<Client | null>(null)
  const { data, error, isFetching } = useGetWhatsAppMessagesQuery({ page, search: search || undefined, client_id: client?.client_id })
  const isFiltered = search !== '' || client !== null

  return (
    <section aria-label="Sent messages">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Search messages"
          placeholder="Search messages by client, phone, or text..."
          className="sm:max-w-96"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <div className="w-full sm:max-w-64">
          <ClientSelect
            value={client}
            noneText="All Clients"
            onChange={(chosen) => {
              setClient(chosen)
              setPage(1)
            }}
          />
        </div>
      </div>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText={isFiltered ? 'No messages found.' : 'No WhatsApp messages logged yet.'} layout="cards">
        {(messages) => messages.map((message) => <MessageCard key={message.whatsapp_message_id} message={message} showClient />)}
      </PagedList>
    </section>
  )
}
