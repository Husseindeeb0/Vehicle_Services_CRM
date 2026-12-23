import { useGetTemplateOptionsInfiniteQuery, type MessagePurpose, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'
import { MESSAGE_PURPOSES } from '../../../constants/messagePurposes'

const NO_TEMPLATE = 'Write custom message...'

interface TemplateSelectProps {
  purpose: MessagePurpose
  /** null = no template. */
  value: MessageTemplate | null
  disabled: boolean
  onChange: (template: MessageTemplate | null) => void
}

/** A dropdown of the active templates of one purpose. */
export default function TemplateSelect({ purpose, value, disabled, onChange }: TemplateSelectProps) {
  return (
    <ScrollSelect label="Template" text={value?.name ?? NO_TEMPLATE} disabled={disabled}>
      {(close) => (
        <TemplateOptions
          purpose={purpose}
          onSelect={(template) => {
            onChange(template)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function TemplateOptions({ purpose, onSelect }: { purpose: MessagePurpose; onSelect: (template: MessageTemplate | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetTemplateOptionsInfiniteQuery({ purpose, search })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(template) => template.message_template_id}
      getText={(template) => template.name}
      noneText={NO_TEMPLATE}
      emptyText={`No active ${MESSAGE_PURPOSES[purpose].label.toLowerCase()} templates yet.`}
      onSelect={onSelect}
    />
  )
}
