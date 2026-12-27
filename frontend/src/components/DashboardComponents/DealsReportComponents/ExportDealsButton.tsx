import { useExportDealsReportMutation } from '../../../clients/dealsReportApi'
import type { DealsReportQuery } from '../../../types/reportTypes'
import ExportButton from '../../common/ExportButton'

export default function ExportDealsButton({ query, disabled }: { query: DealsReportQuery; disabled: boolean }) {
  const [exportDeals, { isLoading }] = useExportDealsReportMutation()

  return <ExportButton onExport={() => exportDeals(query).unwrap()} isExporting={isLoading} disabled={disabled} />
}
