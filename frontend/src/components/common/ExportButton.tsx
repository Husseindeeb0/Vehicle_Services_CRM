import { Download } from 'lucide-react'
import { showError } from '../../helpers/alerts'
import { getErrorMessage } from '../../store'
import Button from './Button'

interface ExportButtonProps {
  /** Asks the backend for the file. */
  onExport: () => Promise<unknown>
  isExporting: boolean
  disabled?: boolean
}

/** The Excel button of every report. */
export default function ExportButton({
  onExport,
  isExporting,
  disabled = false,
}: ExportButtonProps) {
  const handleExport = async () => {
    try {
      await onExport()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <Button variant="success" disabled={disabled || isExporting} onClick={handleExport}>
      <Download size={16} /> {isExporting ? 'Preparing...' : 'Export to Excel'}
    </Button>
  )
}
