import { Users } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useGetClientQuery } from '../../../clients/clientApi'
import Button from '../../../components/common/Button'
import FormField from '../../../components/common/FormField'
import ListMessage from '../../../components/common/ListMessage'
import Loader from '../../../components/common/Loader'
import PageHeader from '../../../components/common/PageHeader'
import ClientReportProfile from '../../../components/DashboardComponents/ClientReportComponents/ClientReportProfile'
import ClientReportTabs from '../../../components/DashboardComponents/ClientReportComponents/ClientReportTabs'
import ClientsReportTable from '../../../components/DashboardComponents/ClientReportComponents/ClientsReportTable'
import ExportClientButton from '../../../components/DashboardComponents/ClientReportComponents/ExportClientButton'
import ExportClientsButton from '../../../components/DashboardComponents/ClientReportComponents/ExportClientsButton'
import ClientSelect from '../../../components/DashboardComponents/ClientsComponents/ClientSelect'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import { getErrorMessage } from '../../../store'

/** All clients, or everything about the chosen one: personal data, vehicles, deals, leads and services. */
export default function ClientReportPage() {
  // The chosen client is in the address (?client=5), so a client's name on any page can open their report.
  const [searchParams, setSearchParams] = useSearchParams()
  const clientId = Number(searchParams.get('client'))
  const hasClientId = Number.isInteger(clientId) && clientId > 0
  // currentData, not data: another client's report must not show the previous client while it loads.
  const { currentData, error } = useGetClientQuery(clientId, { skip: !hasClientId })
  const client = hasClientId ? (currentData?.data ?? null) : null
  // Here and not in the table, because the Excel file follows the same search.
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()

  return (
    <>
      <PageHeader
        title="Client report"
        description={
          hasClientId
            ? 'All the details of one client. The Excel file has all their deals, leads and services, from all pages.'
            : 'All clients. Choose one to see everything about them. The Excel file has every client that matches the search, from all pages.'
        }
        action={
          hasClientId ? (
            client && <ExportClientButton clientId={client.client_id} />
          ) : (
            <ExportClientsButton search={search} />
          )
        }
      />
      <section
        aria-label="Client"
        className="mb-5 flex flex-wrap items-end gap-x-3 rounded-xl border border-line bg-surface px-4 pt-4 shadow-sm"
      >
        <div className="w-full max-w-md">
          <FormField label="Client" isGroup>
            <ClientSelect
              value={client}
              noneText="All clients"
              onChange={(chosen) =>
                setSearchParams(chosen ? { client: String(chosen.client_id) } : {})
              }
            />
          </FormField>
        </div>
        {hasClientId && (
          <Button variant="secondary" className="mb-4" onClick={() => setSearchParams({})}>
            <Users size={16} /> View all clients
          </Button>
        )}
      </section>

      {!hasClientId && (
        <ClientsReportTable
          page={page}
          onPageChange={setPage}
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          search={search}
        />
      )}
      {hasClientId &&
        !client &&
        (error ? (
          <ListMessage isError>{getErrorMessage(error)}</ListMessage>
        ) : (
          <Loader layout="page" />
        ))}
      {client && (
        // The key starts the tabs, searches and filters again for another client.
        <div key={client.client_id} className="flex flex-col gap-5">
          <ClientReportProfile client={client} />
          <ClientReportTabs clientId={client.client_id} />
        </div>
      )}
    </>
  )
}
