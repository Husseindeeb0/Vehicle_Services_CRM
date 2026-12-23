import { useState } from 'react'
import { useGetMessageTemplatesQuery, type MessagePurpose, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import Input from '../../common/Input'
import PagedList from '../../common/PagedList'
import TableHead from '../../common/TableHead'
import PurposeFilter from './PurposeFilter'
import TemplateFormModal from './TemplateFormModal'
import TemplateRow from './TemplateRow'

interface TemplatesTableProps {
  purpose: MessagePurpose | undefined
  onPurposeChange: (purpose: MessagePurpose | undefined) => void
}

export default function TemplatesTable({ purpose, onPurposeChange }: TemplatesTableProps) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  const [editing, setEditing] = useState<MessageTemplate | null>(null)
  const { data, error, isFetching } = useGetMessageTemplatesQuery({ page, search: search || undefined, purpose })

  return (
    <section aria-label="Message templates">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Search templates"
          placeholder="Search templates by name or text..."
          className="sm:max-w-96"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <PurposeFilter
          value={purpose}
          onChange={(chosen) => {
            onPurposeChange(chosen)
            setPage(1)
          }}
        />
      </div>

      <PagedList data={data} error={error} isFetching={isFetching} onPageChange={setPage} emptyText="No templates found. Create one to speed up WhatsApp messages.">
        {(templates) => (
          <table className="w-full text-left text-sm">
            <TableHead columns={['Name', 'Purpose', 'Message Body', 'Status', 'Actions']} />
            <tbody>
              {templates.map((template) => (
                <TemplateRow key={template.message_template_id} template={template} onEdit={() => setEditing(template)} />
              ))}
            </tbody>
          </table>
        )}
      </PagedList>
      <TemplateFormModal open={editing !== null} template={editing} onClose={() => setEditing(null)} />
    </section>
  )
}
