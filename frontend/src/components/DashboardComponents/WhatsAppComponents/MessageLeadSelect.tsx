import { useGetMessageLeadsInfiniteQuery, type MessageLead } from '../../../clients/whatsappMessageApi'
import { getMessageLeadText } from '../../../helpers/messageLeads'
import { useSearchInput } from '../../../hooks/useSearchInput'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

const GENERAL = 'General (no lead or deal)'

interface MessageLeadSelectProps {
  clientId: number
  /** null = General. */
  value: MessageLead | null
  isLoading: boolean
  onChange: (lead: MessageLead | null) => void
}

/** A dropdown of what a message can be about: the client's open leads and active deals. */
export default function MessageLeadSelect({ clientId, value, isLoading, onChange }: MessageLeadSelectProps) {
  return (
    <ScrollSelect label="Regarding" text={isLoading ? 'Loading...' : value ? getMessageLeadText(value) : GENERAL} disabled={isLoading}>
      {(close) => (
        <MessageLeadOptions
          clientId={clientId}
          onSelect={(lead) => {
            onChange(lead)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function MessageLeadOptions({ clientId, onSelect }: { clientId: number; onSelect: (lead: MessageLead | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetMessageLeadsInfiniteQuery({ client_id: clientId, search })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(lead) => lead.lead_id}
      getText={getMessageLeadText}
      noneText={GENERAL}
      emptyText="No open leads or active deals."
      onSelect={onSelect}
    />
  )
}
