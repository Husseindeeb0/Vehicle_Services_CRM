import { useExportServicesReportMutation } from '../../../clients/servicesReportApi'
import type { ServicesReportQuery } from '../../../types/reportTypes'
import ExportButton from '../../common/ExportButton'

export default function ExportServicesButton({ query }: { query: ServicesReportQuery }) {
  const [exportServices, { isLoading }] = useExportServicesReportMutation()

  return <ExportButton onExport={() => exportServices(query).unwrap()} isExporting={isLoading} />
}
