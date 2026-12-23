import { useGetLossReasonOptionsInfiniteQuery } from '../../../clients/lossReasonApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import type { LossReason } from '../../../types/lossReasonTypes'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

interface LossReasonSelectProps {
  /** Offers the reasons of this service and the ones for all services. undefined = no service yet: every reason. */
  serviceId: number | undefined
  value: Pick<LossReason, 'name'> | null
  onChange: (lossReason: LossReason | null) => void
}

/** A dropdown of the active reasons that fit a service. */
export default function LossReasonSelect({ serviceId, value, onChange }: LossReasonSelectProps) {
  return (
    <ScrollSelect label="Loss reason" text={value?.name ?? 'Select a reason...'} isPlaceholder={!value}>
      {(close) => (
        <LossReasonOptions
          serviceId={serviceId}
          onSelect={(lossReason) => {
            onChange(lossReason)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function LossReasonOptions({ serviceId, onSelect }: { serviceId: number | undefined; onSelect: (lossReason: LossReason | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetLossReasonOptionsInfiniteQuery({ service_id: serviceId, search })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(lossReason) => lossReason.loss_reason_id}
      getText={(lossReason) => lossReason.name}
      emptyText="No reasons for this service yet. Add one in Loss Reasons."
      onSelect={onSelect}
    />
  )
}
