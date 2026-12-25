import { Download } from 'lucide-react'
import { useExportServicesReportMutation } from '../../../clients/servicesReportApi'
import { showError } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { ServicesReportQuery } from '../../../types/reportTypes'
import Button from '../../common/Button'

export default function ExportServicesButton({ query }: { query: ServicesReportQuery }) {
  const [exportServices, { isLoading }] = useExportServicesReportMutation()

  const handleExport = async () => {
    try {
      await exportServices(query).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <Button variant="success" disabled={isLoading} onClick={handleExport}>
      <Download size={16} /> {isLoading ? 'Preparing...' : 'Export to Excel'}
    </Button>
  )
}
