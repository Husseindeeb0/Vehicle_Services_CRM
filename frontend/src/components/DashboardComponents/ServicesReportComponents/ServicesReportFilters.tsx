import { ListFilter, RotateCcw } from 'lucide-react'
import { SERVICES_REPORT_RECORDS } from '../../../constants/servicesReportRecords'
import { getDefaultServicesReportFilters, type ServicesReportFilters as Filters } from '../../../helpers/servicesReportFilters'
import type { ServicesReportRecords } from '../../../types/reportTypes'
import Button from '../../common/Button'
import FormField from '../../common/FormField'
import Select from '../../common/Select'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import PeriodSelect from './PeriodSelect'

const CHOICES = Object.entries(SERVICES_REPORT_RECORDS) as [ServicesReportRecords, (typeof SERVICES_REPORT_RECORDS)[ServicesReportRecords]][]

interface ServicesReportFiltersProps {
  filters: Filters
  onChange: (filters: Filters) => void
}

export default function ServicesReportFilters({ filters, onChange }: ServicesReportFiltersProps) {
  const set = (values: Partial<Filters>) => onChange({ ...filters, ...values })
  const records = SERVICES_REPORT_RECORDS[filters.records]
  const defaults = getDefaultServicesReportFilters()
  const isUnchanged = Object.entries(defaults).every(([name, value]) => filters[name as keyof Filters] === value)

  return (
    <section aria-label="Filters" className="mb-5 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <ListFilter size={18} className="text-primary" aria-hidden />
          Filters
        </h2>
        <Button variant="secondary" disabled={isUnchanged} onClick={() => onChange(defaults)}>
          <RotateCcw size={15} aria-hidden />
          Clear filters
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField label="Count">
          {/* The second dropdown has other choices for leads, so it starts again with its first one. */}
          <Select value={records.type} onChange={(event) => set({ records: event.target.value === 'leads' ? 'all_leads' : 'successful_deals' })}>
            <option value="deals">Deals</option>
            <option value="leads">Leads</option>
          </Select>
        </FormField>
        <FormField label={records.type === 'deals' ? 'Which deals' : 'Which leads'}>
          <Select value={filters.records} onChange={(event) => set({ records: event.target.value as ServicesReportRecords })}>
            {CHOICES.filter(([, choice]) => choice.type === records.type).map(([value, choice]) => (
              <option key={value} value={value}>
                {choice.option}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Service" isGroup>
          <ServiceSelect value={filters.service} noneText="All services" onChange={(service) => set({ service })} />
        </FormField>
        <FormField label="Show by">
          <Select value={filters.period} onChange={(event) => set({ period: event.target.value as Filters['period'] })}>
            <option value="month">Month</option>
            <option value="year">Year</option>
          </Select>
        </FormField>
        <FormField label="From" isGroup>
          <PeriodSelect label="From" value={filters.from} onlyYear={filters.period === 'year'} onChange={(from) => set({ from })} />
        </FormField>
        <FormField label="To" isGroup>
          <PeriodSelect label="To" value={filters.to} onlyYear={filters.period === 'year'} onChange={(to) => set({ to })} />
        </FormField>
      </div>
      <p className="text-xs text-muted">{records.note}</p>
    </section>
  )
}
