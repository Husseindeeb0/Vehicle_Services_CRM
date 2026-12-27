<<<<<<< HEAD
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Users } from 'lucide-react'
import * as XLSX from 'xlsx'
import { useGetClientQuery, useGetClientsQuery, type Client } from '../../../clients/clientApi'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import { useGetClientServicesQuery } from '../../../clients/clientReportApi'
import { formatDay } from '../../../helpers/dates'
import { formatPlate } from '../../../helpers/vehicles'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
=======
import { FileBarChart2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useGetClientQuery } from '../../../clients/clientApi'
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
import FormField from '../../../components/common/FormField'
import ListMessage from '../../../components/common/ListMessage'
import Loader from '../../../components/common/Loader'
import PageHeader from '../../../components/common/PageHeader'
import ClientReportProfile from '../../../components/DashboardComponents/ClientReportComponents/ClientReportProfile'
import ClientReportTabs from '../../../components/DashboardComponents/ClientReportComponents/ClientReportTabs'
import ClientSelect from '../../../components/DashboardComponents/ClientsComponents/ClientSelect'
import { getErrorMessage } from '../../../store'

/** Everything about one client (or a summary table of all clients), with Excel export. */
export default function ClientReportPage() {
<<<<<<< HEAD
  const [searchParams, setSearchParams] = useSearchParams()
  const paramClientId = Number(searchParams.get('client_id')) || null
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)

  const { data: paramClientResponse } = useGetClientQuery(paramClientId ?? 0, {
    skip: !paramClientId || selectedClient?.client_id === paramClientId,
  })
  const client = selectedClient?.client_id === paramClientId ? selectedClient : (paramClientResponse?.data ?? null)

  const { data: allClientsResponse, isLoading: isLoadingAll } = useGetClientsQuery(
    { page: 1, include_archived: false },
    { skip: !!client },
  )
  const allClients = allClientsResponse?.data ?? []

  // Used for Excel export when a single client is selected.
  const clientId = client?.client_id ?? 0
  const { data: dealsResponse } = useGetDealsQuery({ page: 1, client_id: clientId }, { skip: !clientId })
  const { data: leadsResponse } = useGetLeadsQuery({ page: 1, client_id: clientId }, { skip: !clientId })
  const { data: servicesResponse } = useGetClientServicesQuery({ page: 1, client_id: clientId }, { skip: !clientId })

  const handleSelectClient = (next: Client | null) => {
    setSelectedClient(next)
    if (next) {
      setSearchParams({ client_id: String(next.client_id) })
    } else {
      setSearchParams({})
    }
  }

  const handleViewAll = () => {
    setSelectedClient(null)
    setSearchParams({})
  }

  const handleExportExcel = () => {
    const workbook = XLSX.utils.book_new()

    if (client) {
      const profileRows = [
        {
          'Full Name': client.full_name,
          Phone: client.phone,
          Email: client.email ?? '',
          Address: client.address ?? '',
          Status: client.status?.name ?? `Status #${client.status_id}`,
          'Follow-up Date': client.follow_up_date ? formatDay(client.follow_up_date) : '',
          Vehicles: (client.vehicles ?? []).map((v) => formatPlate(v)).join(', '),
          Notes: client.notes ?? '',
        },
      ]
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(profileRows), 'Profile')

      const dealsRows = (dealsResponse?.data ?? []).map((d) => ({
        'Deal ID': d.deal_id,
        Service: d.service?.name ?? '',
        Status: d.status?.name ?? '',
        Amount: d.amount ?? '',
        'Start Date': d.start_date ? formatDay(d.start_date) : '',
        'End Date': d.end_date ? formatDay(d.end_date) : '',
      }))
      if (dealsRows.length > 0) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dealsRows), 'Deals')
      }

      const leadsRows = (leadsResponse?.data ?? []).map((l) => ({
        'Lead ID': l.lead_id,
        Service: l.service?.name ?? '',
        Status: l.status?.name ?? '',
        Source: l.source ?? '',
        Notes: l.notes ?? '',
      }))
      if (leadsRows.length > 0) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(leadsRows), 'Leads')
      }

      const servicesRows = (servicesResponse?.data ?? []).map((s) => ({
        Service: s.service_name ?? '',
        Category: s.category_name ?? '',
        Deals: s.deals_count ?? 0,
        Leads: s.leads_count ?? 0,
      }))
      if (servicesRows.length > 0) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(servicesRows), 'Services')
      }

      const safeName = client.full_name.replace(/[^a-z0-9]+/gi, '_').toLowerCase()
      XLSX.writeFile(workbook, `client_report_${safeName}.xlsx`)
    } else {
      const rows = allClients.map((c) => ({
        'Client ID': c.client_id,
        'Full Name': c.full_name,
        Phone: c.phone,
        Email: c.email ?? '',
        Address: c.address ?? '',
        Status: c.status?.name ?? `Status #${c.status_id}`,
        Vehicles: (c.vehicles ?? []).map((v) => formatPlate(v)).join(', '),
        'Follow-up Date': c.follow_up_date ? formatDay(c.follow_up_date) : '',
      }))
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'All Clients')
      XLSX.writeFile(workbook, 'clients_report_all.xlsx')
    }
  }

  return (
    <>
      <PageHeader
        title="Client report"
        description={
          client
            ? 'Viewing personal data, deals, leads, and services for the selected client.'
            : 'Showing a summary of all clients. Select a specific client or export to Excel.'
        }
        action={
          <Button variant="primary" size="small" onClick={handleExportExcel}>
            <Download size={15} /> Export as Excel
          </Button>
        }
      />

      <section aria-label="Client" className="mb-5 rounded-xl border border-line bg-surface px-4 pt-4 pb-3 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1 max-w-md">
            <FormField label="Client" isGroup>
              <ClientSelect value={client} noneText="Choose a client..." onChange={handleSelectClient} />
            </FormField>
          </div>
          {client && (
            <div className="mb-4">
              <Button variant="secondary" size="small" onClick={handleViewAll}>
                <Users size={15} /> View All Clients
              </Button>
            </div>
          )}
=======
  // The chosen client is in the address (?client=5), so a client's name on any page can open their report.
  const [searchParams, setSearchParams] = useSearchParams()
  const clientId = Number(searchParams.get('client'))
  const hasClientId = Number.isInteger(clientId) && clientId > 0
  // currentData, not data: another client's report must not show the previous client while it loads.
  const { currentData, error } = useGetClientQuery(clientId, { skip: !hasClientId })
  const client = currentData?.data ?? null

  return (
    <>
      <PageHeader title="Client report" description="Select a client to view their personal data, deals, leads, and services." />
      <section aria-label="Client" className="mb-5 rounded-xl border border-line bg-surface px-4 pt-4 shadow-sm">
        <div className="max-w-md">
          <FormField label="Client" isGroup>
            <ClientSelect value={client} noneText="Choose a client..." onChange={(chosen) => setSearchParams(chosen ? { client: String(chosen.client_id) } : {})} />
          </FormField>
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
        </div>
      </section>

      {hasClientId && !client && (error ? <ListMessage isError>{getErrorMessage(error)}</ListMessage> : <Loader layout="page" />)}
      {client && (
        // The key starts the tabs, searches and filters again for another client.
        <div key={client.client_id} className="flex flex-col gap-5">
          <ClientReportProfile client={client} />
          <ClientReportTabs clientId={client.client_id} />
        </div>
<<<<<<< HEAD
      ) : (
        <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">All Clients ({allClients.length})</h2>
            <p className="text-xs text-muted">Click a client name to open their full report</p>
          </div>
          {isLoadingAll ? (
            <p className="px-4 py-10 text-center text-sm text-muted">Loading clients...</p>
          ) : allClients.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted">No clients found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-slate-50 text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Vehicles</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Follow-up</th>
                  </tr>
                </thead>
                <tbody>
                  {allClients.map((c) => (
                    <tr key={c.client_id} className="border-b border-line last:border-b-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSelectClient(c)}
                          className="font-semibold text-blue-600 hover:underline text-left"
                        >
                          {c.full_name}
                        </button>
                        {c.email && <p className="text-xs text-muted">{c.email}</p>}
                      </td>
                      <td className="px-4 py-3">{c.phone}</td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {(c.vehicles ?? []).length > 0
                          ? (c.vehicles ?? []).map((v) => formatPlate(v)).join(', ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{c.status?.name ?? `Status #${c.status_id}`}</Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {c.follow_up_date ? formatDay(c.follow_up_date) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
=======
      )}
      {!hasClientId && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-14 text-center text-sm text-muted">
          <FileBarChart2 size={28} className="text-slate-400" aria-hidden />
          <p>Select a client from the filter above to view their full report.</p>
        </div>
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938
      )}
    </>
  )
}
