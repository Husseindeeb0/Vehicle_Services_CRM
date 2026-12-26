import { FileBarChart2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useGetClientQuery } from '../../../clients/clientApi'
import FormField from '../../../components/common/FormField'
import ListMessage from '../../../components/common/ListMessage'
import Loader from '../../../components/common/Loader'
import PageHeader from '../../../components/common/PageHeader'
import ClientReportProfile from '../../../components/DashboardComponents/ClientReportComponents/ClientReportProfile'
import ClientReportTabs from '../../../components/DashboardComponents/ClientReportComponents/ClientReportTabs'
import ClientSelect from '../../../components/DashboardComponents/ClientsComponents/ClientSelect'
import { getErrorMessage } from '../../../store'

/** Everything about one client: personal data, vehicles, deals, leads and services. */
export default function ClientReportPage() {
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
        </div>
      </section>

      {hasClientId && !client && (error ? <ListMessage isError>{getErrorMessage(error)}</ListMessage> : <Loader layout="page" />)}
      {client && (
        // The key starts the tabs, searches and filters again for another client.
        <div key={client.client_id} className="flex flex-col gap-5">
          <ClientReportProfile client={client} />
          <ClientReportTabs clientId={client.client_id} />
        </div>
      )}
      {!hasClientId && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-14 text-center text-sm text-muted">
          <FileBarChart2 size={28} className="text-slate-400" aria-hidden />
          <p>Select a client from the filter above to view their full report.</p>
        </div>
      )}
    </>
  )
}
