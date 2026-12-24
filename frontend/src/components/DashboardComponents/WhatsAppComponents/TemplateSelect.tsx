import { useGetTemplateOptionsInfiniteQuery, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { useSearchInput } from '../../../hooks/useSearchInput'
import ScrollOptions from '../../common/ScrollOptions'
import ScrollSelect from '../../common/ScrollSelect'

const NO_TEMPLATE = 'Write custom message...'

interface TemplateSelectProps {
  /** null = no template. */
  value: MessageTemplate | null
  /** For a message without a lead or deal. */
  onlyWelcome?: boolean
  disabled: boolean
  onChange: (template: MessageTemplate | null) => void
}

/** A dropdown of the templates. */
export default function TemplateSelect({ value, onlyWelcome = false, disabled, onChange }: TemplateSelectProps) {
  return (
    <ScrollSelect label="Template" text={value?.name ?? NO_TEMPLATE} disabled={disabled}>
      {(close) => (
        <TemplateOptions
          onlyWelcome={onlyWelcome}
          onSelect={(template) => {
            onChange(template)
            close()
          }}
        />
      )}
    </ScrollSelect>
  )
}

function TemplateOptions({ onlyWelcome, onSelect }: { onlyWelcome: boolean; onSelect: (template: MessageTemplate | null) => void }) {
  const { searchInput, setSearchInput, search } = useSearchInput()
  const query = useGetTemplateOptionsInfiniteQuery({ search, system_key: onlyWelcome ? 'welcome' : undefined })

  return (
    <ScrollOptions
      query={query}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      getKey={(template) => template.message_template_id}
      getText={(template) => template.name}
      noneText={NO_TEMPLATE}
      emptyText="No templates yet."
      onSelect={onSelect}
    />
  )
}
