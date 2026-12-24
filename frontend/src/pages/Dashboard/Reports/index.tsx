import { useMemo, useState } from 'react'
import { Briefcase, Car, FileBarChart2, Target, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGetClientQuery, type Client } from '../../../clients/clientApi'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import { useGetStatusesQuery } from '../../../clients/statusApi'
import Badge from '../../../components/common/Badge'
import Input from '../../../components/common/Input'
import PageHeader from '../../../components/common/PageHeader'
import PagedList from '../../../components/common/PagedList'
import Select from '../../../components/common/Select'
import TableHead from '../../../components/common/TableHead'
import Tabs from '../../../components/common/Tabs'
import ClientSelect from '../../../components/DashboardComponents/ClientsComponents/ClientSelect'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import { formatDay } from '../../../helpers/dates'

type ReportTab = 'deals' | 'leads' | 'services'

const REPORT_TABS: Array<{ id: ReportTab; label: string; icon: typeof Briefcase }> = [
  { id: 'deals', label: 'Deals', icon: Briefcase },
  { id: 'leads', label: 'Leads', icon: Target },
  { id: 'services', label: 'Services', icon: Wrench },
]

export default function ReportsPage() {
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [tab, setTab] = useState<ReportTab>('deals')

  const clientId = selectedClient?.client_id
  const { data: clientDetails } = useGetClientQuery(clientId!, { skip: !clientId })
  const client = clientDetails?.data ?? selectedClient

  // Deals tab state
  const dealsPager = usePagedSearch()
  const [dealStatusId, setDealStatusId] = useState<number>()
  const [dealServiceId, setDealServiceId] = useState<number>()
  const { data: dealStatuses } = useGetStatusesQuery('deal')
  const dealsQuery = useGetDealsQuery(
    {
      page: dealsPager.page,
      client_id: clientId,
      search: dealsPager.search || undefined,
      status_id: dealStatusId,
      service_id: dealServiceId,
    },
    { skip: !clientId }
  )

  // Leads tab state
  const leadsPager = usePagedSearch()
  const [leadStatusId, setLeadStatusId] = useState<number>()
  const [leadServiceId, setLeadServiceId] = useState<number>()
  const { data: leadStatuses } = useGetStatusesQuery('lead')
  const leadsQuery = useGetLeadsQuery(
    {
      page: leadsPager.page,
      client_id: clientId,
      search: leadsPager.search || undefined,
      status_id: leadStatusId,
      service_id: leadServiceId,
    },
    { skip: !clientId }
  )

  // Services tab state (derived from client's leads & deals)
  const [serviceSearch, setServiceSearch] = useState('')
  const [serviceFilterId, setServiceFilterId] = useState<number>()

  const clientServices = useMemo(() => {
    const map = new Map<
      number,
      { service_id: number; name: string; leadsCount: number; dealsCount: number; lastDate: string }
    >()
    for (const lead of leadsQuery.data?.data ?? []) {
      const existing = map.get(lead.service.service_id)
      const date = lead.created_at?.slice(0, 10) ?? ''
      if (existing) {
        existing.leadsCount += 1
        if (date > existing.lastDate) existing.lastDate = date
      } else {
        map.set(lead.service.service_id, {
          service_id: lead.service.service_id,
          name: lead.service.name,
          leadsCount: 1,
          dealsCount: 0,
          lastDate: date,
        })
      }
    }
    for (const deal of dealsQuery.data?.data ?? []) {
      const existing = map.get(deal.service.service_id)
      const date = deal.created_at?.slice(0, 10) ?? ''
      if (existing) {
        existing.dealsCount += 1
        if (date > existing.lastDate) existing.lastDate = date
      } else {
        map.set(deal.service.service_id, {
          service_id: deal.service.service_id,
          name: deal.service.name,
          leadsCount: 0,
          dealsCount: 1,
          lastDate: date,
        })
      }
    }
    return Array.from(map.values())
  }, [leadsQuery.data, dealsQuery.data])

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase()
    return clientServices.filter((s) => {
      if (serviceFilterId && s.service_id !== serviceFilterId) return false
      if (q && !s.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [clientServices, serviceSearch, serviceFilterId])

  const handleClientChange = (chosen: Client | null) => {
    setSelectedClient(chosen)
    dealsPager.setPage(1)
    leadsPager.setPage(1)
    setDealStatusId(undefined)
    setDealServiceId(undefined)
    setLeadStatusId(undefined)
    setLeadServiceId(undefined)
    setServiceSearch('')
    setServiceFilterId(undefined)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Client Report"
        description="Select a client to view their personal data, deals, leads, and subscribed services."
      />

      {/* Top Filter: Client Selector */}
      <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <div className="max-w-md">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
            Select Client
          </label>
          <ClientSelect value={selectedClient} noneText="Choose a client..." onChange={handleClientChange} />
        </div>
      </div>

      {!client ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-14 text-center text-sm text-muted">
          <FileBarChart2 size={28} className="text-slate-400" />
          <p>Select a client from the filter above to view their full report.</p>
        </div>
      ) : (
        <>
          {/* Header / Personal Data Card */}
          <section className="rounded-xl border border-line bg-surface p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">{client.full_name}</h2>
                <p className="text-xs text-muted">Personal Data &amp; Vehicles</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="blue">{client.status?.name ?? `Status #${client.status_id}`}</Badge>
                <Link
                  to={`/clients/${client.client_id}`}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Open Profile →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Phone</p>
                <p className="text-sm font-medium text-ink">{client.phone}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Email</p>
                <p className="text-sm font-medium text-ink">{client.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Address</p>
                <p className="text-sm font-medium text-ink">{client.address || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Follow-up Date</p>
                <p className="text-sm font-medium text-ink">
                  {client.follow_up_date ? formatDay(client.follow_up_date) : '—'}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-line pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <Car size={14} /> Vehicles ({client.vehicles?.length ?? 0})
              </p>
              {client.vehicles && client.vehicles.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {client.vehicles.map((v) => (
                    <span
                      key={v.vehicle_id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-3 py-1 text-xs font-medium text-ink"
                    >
                      <strong>{[v.plate_code, v.plate_number].filter(Boolean).join(' ')}</strong>
                      {(v.make || v.model) && (
                        <span className="text-muted">• {[v.make, v.model].filter(Boolean).join(' ')}</span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">No vehicles registered.</p>
              )}
            </div>
          </section>

          {/* 3 Tabs: Deals, Leads, Services */}
          <Tabs
            label="Client report sections"
            items={REPORT_TABS.map((item) => ({
              value: item.id,
              label: item.label,
              icon: item.icon,
              count:
                item.id === 'deals'
                  ? dealsQuery.data?.meta.total
                  : item.id === 'leads'
                    ? leadsQuery.data?.meta.total
                    : clientServices.length,
            }))}
            value={tab}
            onChange={setTab}
          />

          {/* Tab 1: Deals */}
          {tab === 'deals' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  type="search"
                  placeholder="Search deals..."
                  className="sm:max-w-72"
                  value={dealsPager.searchInput}
                  onChange={(e) => dealsPager.setSearchInput(e.target.value)}
                />
                <Select
                  className="sm:max-w-52"
                  value={dealStatusId ?? ''}
                  onChange={(e) => {
                    setDealStatusId(e.target.value ? Number(e.target.value) : undefined)
                    dealsPager.setPage(1)
                  }}
                >
                  <option value="">All Statuses</option>
                  {(dealStatuses ?? []).map((s) => (
                    <option key={s.status_id} value={s.status_id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Select
                  className="sm:max-w-52"
                  value={dealServiceId ?? ''}
                  onChange={(e) => {
                    setDealServiceId(e.target.value ? Number(e.target.value) : undefined)
                    dealsPager.setPage(1)
                  }}
                >
                  <option value="">All Services</option>
                  {clientServices.map((s) => (
                    <option key={s.service_id} value={s.service_id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              <PagedList
                data={dealsQuery.data}
                error={dealsQuery.error}
                isFetching={dealsQuery.isFetching}
                onPageChange={dealsPager.setPage}
                emptyText="No deals found for this client."
              >
                {(deals) => (
                  <table className="w-full text-left text-sm">
                    <TableHead columns={['Deal', 'Service', 'Vehicle', 'Amount', 'Status', 'Expires']} />
                    <tbody>
                      {deals.map((deal) => (
                        <tr key={deal.deal_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold">#{deal.deal_id}</td>
                          <td className="px-4 py-3">
                            {deal.service.name}
                            {deal.sub_service ? ` (${deal.sub_service.name})` : ''}
                          </td>
                          <td className="px-4 py-3">
                            {deal.vehicle
                              ? [deal.vehicle.plate_code, deal.vehicle.plate_number].filter(Boolean).join(' ')
                              : '—'}
                          </td>
                          <td className="px-4 py-3">{deal.amount ? `$${deal.amount}` : '—'}</td>
                          <td className="px-4 py-3">
                            <Badge tone="blue">{deal.status.name}</Badge>
                          </td>
                          <td className="px-4 py-3">{deal.expires_at ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </PagedList>
            </section>
          )}

          {/* Tab 2: Leads */}
          {tab === 'leads' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  type="search"
                  placeholder="Search leads..."
                  className="sm:max-w-72"
                  value={leadsPager.searchInput}
                  onChange={(e) => leadsPager.setSearchInput(e.target.value)}
                />
                <Select
                  className="sm:max-w-52"
                  value={leadStatusId ?? ''}
                  onChange={(e) => {
                    setLeadStatusId(e.target.value ? Number(e.target.value) : undefined)
                    leadsPager.setPage(1)
                  }}
                >
                  <option value="">All Statuses</option>
                  {(leadStatuses ?? []).map((s) => (
                    <option key={s.status_id} value={s.status_id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Select
                  className="sm:max-w-52"
                  value={leadServiceId ?? ''}
                  onChange={(e) => {
                    setLeadServiceId(e.target.value ? Number(e.target.value) : undefined)
                    leadsPager.setPage(1)
                  }}
                >
                  <option value="">All Services</option>
                  {clientServices.map((s) => (
                    <option key={s.service_id} value={s.service_id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              <PagedList
                data={leadsQuery.data}
                error={leadsQuery.error}
                isFetching={leadsQuery.isFetching}
                onPageChange={leadsPager.setPage}
                emptyText="No leads found for this client."
              >
                {(leads) => (
                  <table className="w-full text-left text-sm">
                    <TableHead columns={['Lead', 'Service', 'Vehicle', 'Amount', 'Status', 'Due Date']} />
                    <tbody>
                      {leads.map((lead) => (
                        <tr key={lead.lead_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold">#{lead.lead_id}</td>
                          <td className="px-4 py-3">
                            {lead.service.name}
                            {lead.sub_service ? ` (${lead.sub_service.name})` : ''}
                          </td>
                          <td className="px-4 py-3">
                            {lead.vehicle
                              ? [lead.vehicle.plate_code, lead.vehicle.plate_number].filter(Boolean).join(' ')
                              : '—'}
                          </td>
                          <td className="px-4 py-3">{lead.amount ? `$${lead.amount}` : '—'}</td>
                          <td className="px-4 py-3">
                            <Badge tone="blue">{lead.status.name}</Badge>
                          </td>
                          <td className="px-4 py-3">{lead.due_date ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </PagedList>
            </section>
          )}

          {/* Tab 3: Services */}
          {tab === 'services' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  type="search"
                  placeholder="Search services..."
                  className="sm:max-w-72"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                />
                <Select
                  className="sm:max-w-52"
                  value={serviceFilterId ?? ''}
                  onChange={(e) =>
                    setServiceFilterId(e.target.value ? Number(e.target.value) : undefined)
                  }
                >
                  <option value="">All Services</option>
                  {clientServices.map((s) => (
                    <option key={s.service_id} value={s.service_id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
                <table className="w-full text-left text-sm">
                  <TableHead columns={['Service', 'Leads', 'Deals', 'Last Activity']} />
                  <tbody>
                    {filteredServices.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-muted">
                          No services found for this client.
                        </td>
                      </tr>
                    ) : (
                      filteredServices.map((service) => (
                        <tr key={service.service_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold">{service.name}</td>
                          <td className="px-4 py-3">{service.leadsCount}</td>
                          <td className="px-4 py-3">{service.dealsCount}</td>
                          <td className="px-4 py-3">{service.lastDate || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
