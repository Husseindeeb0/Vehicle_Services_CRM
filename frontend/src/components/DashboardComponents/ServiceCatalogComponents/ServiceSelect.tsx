import { useGetServiceOptionsInfiniteQuery } from '../../../clients/serviceApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import type { Service } from '../../../types/serviceTypes'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

interface ServiceSelectProps {
  value: Pick<Service, 'service_id' | 'name'> | null
  onChange: (service: Service | null) => void
  /** Makes "no service" a choice, such as "All services". */
  noneText?: string
  /** Hides the inactive services, for a form. A filter shows them too. */
  onlyActive?: boolean
}

/** A dropdown of the services. */
export default function ServiceSelect({ value, onChange, noneText, onlyActive = false }: ServiceSelectProps) {
  return (
    <ScrollSelect label="Service" text={value?.name ?? noneText ?? 'Select a service...'} isPlaceholder={!value && !noneText}>
      {(close) => (
        <ServiceOptions
          noneText={noneText}
          onlyActive={onlyActive}
          onSelect={(service) => {
            onChange(service)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

interface ServiceOptionsProps {
  noneText?: string
  onlyActive: boolean
  onSelect: (service: Service | null) => void
}

function ServiceOptions({ noneText, onlyActive, onSelect }: ServiceOptionsProps) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetServiceOptionsInfiniteQuery({ search, is_active: onlyActive || undefined })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(service) => service.service_id}
      getText={(service) => (service.is_active ? service.name : `${service.name} (inactive)`)}
      noneText={noneText}
      emptyText="No services yet."
      onSelect={onSelect}
    />
  )
}
