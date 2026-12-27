import { useExportClientsReportMutation } from '../../../clients/clientReportApi'
import ExportButton from '../../common/ExportButton'

/** One row for each client that matches the search, from all pages. */
export default function ExportClientsButton({ search }: { search: string }) {
  const [exportClients, { isLoading }] = useExportClientsReportMutation()

  return (
    <ExportButton
      onExport={() => exportClients({ search: search || undefined }).unwrap()}
      isExporting={isLoading}
    />
  )
}
