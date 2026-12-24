import { Download } from 'lucide-react'
import { useExportDealsReportMutation } from '../../../clients/dealsReportApi'
import { showError } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { DealsReportQuery } from '../../../types/reportTypes'
import Button from '../../common/Button'

export default function ExportDealsButton({ query, disabled }: { query: DealsReportQuery; disabled: boolean }) {
  const [exportDeals, { isLoading }] = useExportDealsReportMutation()

  const handleExport = async () => {
    try {
      await exportDeals(query).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <Button variant="success" disabled={disabled || isLoading} onClick={handleExport}>
      <Download size={16} /> {isLoading ? 'Preparing...' : 'Export to Excel'}
    </Button>
  )
}
