import { useGetClientOptionsInfiniteQuery, type Client } from '../../../clients/clientApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

interface ClientSelectProps {
  value: Pick<Client, 'full_name' | 'phone'> | null
  onChange: (client: Client | null) => void
  /** Makes "no client" a choice, such as "All clients" in a filter. */
  noneText?: string
}

/** A dropdown of the clients that are not archived. */
export default function ClientSelect({ value, onChange, noneText }: ClientSelectProps) {
  return (
    <ScrollSelect label="Client" text={value ? `${value.full_name} (${value.phone})` : (noneText ?? 'Select a client...')} isPlaceholder={!value && !noneText}>
      {(close) => (
        <ClientOptions
          noneText={noneText}
          onSelect={(client) => {
            onChange(client)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function ClientOptions({ noneText, onSelect }: { noneText?: string; onSelect: (client: Client | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetClientOptionsInfiniteQuery(search)

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(client) => client.client_id}
      getText={(client) => `${client.full_name} (${client.phone})`}
      noneText={noneText}
      emptyText="No clients yet."
      onSelect={onSelect}
    />
  )
}
