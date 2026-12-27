import { useExportClientReportMutation } from '../../../clients/clientReportApi'
import ExportButton from '../../common/ExportButton'

/** One client: their details, vehicles, deals, leads and services, each in its own sheet. */
export default function ExportClientButton({ clientId }: { clientId: number }) {
  const [exportClient, { isLoading }] = useExportClientReportMutation()

  return <ExportButton onExport={() => exportClient(clientId).unwrap()} isExporting={isLoading} />
}
