import { useGetSubServiceOptionsInfiniteQuery } from '../../../clients/serviceApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import type { SubService } from '../../../types/serviceTypes'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

interface SubServiceSelectProps {
  serviceId: number
  value: Pick<SubService, 'name'> | null
  onChange: (subService: SubService | null) => void
  /** Makes "no sub-service" a choice. */
  noneText?: string
}

/** A dropdown of the active sub-services of one service. */
export default function SubServiceSelect({ serviceId, value, onChange, noneText }: SubServiceSelectProps) {
  return (
    <ScrollSelect label="Sub-service" text={value?.name ?? noneText ?? 'Select a sub-service...'} isPlaceholder={!value}>
      {(close) => (
        <SubServiceOptions
          serviceId={serviceId}
          noneText={noneText}
          onSelect={(subService) => {
            onChange(subService)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function SubServiceOptions({ serviceId, noneText, onSelect }: { serviceId: number; noneText?: string; onSelect: (subService: SubService | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetSubServiceOptionsInfiniteQuery({ service_id: serviceId, search })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(subService) => subService.sub_service_id}
      getText={(subService) => subService.name}
      noneText={noneText}
      emptyText="No active sub-services."
      onSelect={onSelect}
    />
  )
}
