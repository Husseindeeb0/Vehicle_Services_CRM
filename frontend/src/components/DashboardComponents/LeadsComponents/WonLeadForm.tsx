import { useState, type FormEvent } from 'react'
import { useUpdateLeadMutation } from '../../../clients/leadApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { getErrorMessage } from '../../../store'
import type { Lead } from '../../../types/leadTypes'
import { optionalText } from '../../../validators/sharedValidator'
import FormActions from '../../common/FormActions'
import FormField from '../../common/FormField'
import Textarea from '../../common/Textarea'
import RecordSummary from './RecordSummary'

/** A won lead stays as it was, because its deal took over. Only the notes can change. */
export default function WonLeadForm({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const [notes, setNotes] = useState(lead.notes ?? '')
  const [error, setError] = useState<string>()
  const [updateLead, { isLoading: isSaving }] = useUpdateLeadMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = optionalText(notes, 'Notes', 2000)
    setError(found)
    if (found) {
      return
    }

    try {
      await updateLead({ lead_id: lead.lead_id, notes: notes.trim() || null }).unwrap()
      showSuccess('Lead updated')
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <RecordSummary record={lead} />
      <p className="mb-4 text-sm text-muted">This lead was converted to a deal, so only its notes can be changed. For anything else, open the deal.</p>
      <FormField label="Notes" error={error}>
        <Textarea aria-invalid={Boolean(error)} value={notes} onChange={(event) => setNotes(event.target.value)} />
      </FormField>
      <FormActions isSaving={isSaving} onCancel={onClose} />
    </form>
  )
}
