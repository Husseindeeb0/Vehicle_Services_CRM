import { CalendarDays, ListFilter, RotateCcw } from 'lucide-react'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import { EMPTY_DEALS_REPORT_FILTERS, type DealsReportFilters as Filters } from '../../../helpers/dealsReportFilters'
import type { DealDateType } from '../../../types/reportTypes'
import Button from '../../common/Button'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Select from '../../common/Select'
import ClientSelect from '../ClientsComponents/ClientSelect'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import StatusSelect from '../StatusesComponents/StatusSelect'

const DATE_NAMES: Record<DealDateType, string> = {
  deal: 'Deal date',
  expiry: 'Expiry date',
  invoice: 'Invoice date',
}

interface DealsReportFiltersProps {
  filters: Filters
  onChange: (filters: Filters) => void
}

export default function DealsReportFilters({ filters, onChange }: DealsReportFiltersProps) {
  const { data: statuses = [] } = useGetStatusesQuery('deal')
  const set = (values: Partial<Filters>) => onChange({ ...filters, ...values })
  const dateName = DATE_NAMES[filters.date_type]
  const isUnchanged = Object.entries(EMPTY_DEALS_REPORT_FILTERS).every(([name, value]) => filters[name as keyof Filters] === value)

  return (
    <section aria-label="Filters" className="mb-5 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <ListFilter size={18} className="text-primary" aria-hidden />
          Filters
        </h2>
        <Button variant="secondary" disabled={isUnchanged} onClick={() => onChange(EMPTY_DEALS_REPORT_FILTERS)}>
          <RotateCcw size={15} aria-hidden />
          Clear filters
        </Button>
      </div>

      {/* One box, because the first field decides which date "from" and "to" belong to. Their labels say it too. */}
      <div role="group" aria-label="Date" className="mb-4 rounded-lg border border-line bg-page/60 px-4 pt-3">
        <p className="mb-3 flex items-center gap-2 text-sm text-muted">
          <CalendarDays size={16} className="shrink-0" aria-hidden />
          Choose a date type, then its period
        </p>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-3">
          <FormField label="Date type">
            <Select value={filters.date_type} onChange={(event) => set({ date_type: event.target.value as DealDateType })}>
              {Object.entries(DATE_NAMES).map(([type, name]) => (
                <option key={type} value={type}>
                  {name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={`${dateName} from`}>
            <Input type="date" value={filters.date_from} onChange={(event) => set({ date_from: event.target.value })} />
          </FormField>
          <FormField label={`${dateName} to`}>
            <Input type="date" value={filters.date_to} onChange={(event) => set({ date_to: event.target.value })} />
          </FormField>
        </div>
      </div>

      <div className="-mb-4 grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField label="Client" isGroup>
          <ClientSelect value={filters.client} noneText="All clients" onChange={(client) => set({ client })} />
        </FormField>
        <FormField label="Service" isGroup>
          <ServiceSelect value={filters.service} noneText="All services" onChange={(service) => set({ service })} />
        </FormField>
        <FormField label="Deal status">
          <StatusSelect options={statuses} value={filters.status_id} emptyLabel="All statuses" onChange={(status_id) => set({ status_id })} />
        </FormField>
        <FormField label="Invoice">
          <Select
            value={filters.is_invoice_sent === null ? '' : String(filters.is_invoice_sent)}
            onChange={(event) => set({ is_invoice_sent: event.target.value === '' ? null : event.target.value === 'true' })}
          >
            <option value="">Sent and not sent</option>
            <option value="true">Sent</option>
            <option value="false">Not sent</option>
          </Select>
        </FormField>
      </div>
    </section>
  )
}
