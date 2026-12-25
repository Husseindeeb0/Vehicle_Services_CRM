import { useState, type FormEvent } from 'react'
import { useUpdateDealMutation } from '../../../clients/dealApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { formatLocalDay } from '../../../helpers/dates'
import { getDealForm, getDealPayload } from '../../../helpers/dealForm'
import { getDealStatusBlock } from '../../../helpers/dealStatus'
import { pickChanges } from '../../../helpers/pickChanges'
import { getErrorMessage } from '../../../store'
import type { Deal } from '../../../types/dealTypes'
import type { Status } from '../../../types/statusTypes'
import { validateDeal, type DealForm as DealFormValues } from '../../../validators/dealValidator'
import { hasErrors, type FormErrors } from '../../../validators/sharedValidator'
import FormActions from '../../common/FormActions'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Select from '../../common/Select'
import Textarea from '../../common/Textarea'
import RecordSummary from '../LeadsComponents/RecordSummary'

interface DealFormProps {
  deal: Deal
  statuses: Status[]
  onClose: () => void
}

export default function DealForm({ deal, statuses, onClose }: DealFormProps) {
  const [form, setForm] = useState<DealFormValues>(() => getDealForm(deal))
  const [errors, setErrors] = useState<FormErrors<DealFormValues>>({})
  const [updateDeal, { isLoading: isSaving }] = useUpdateDealMutation()

  const set = (values: Partial<DealFormValues>) => setForm({ ...form, ...values })
  const isCancelled = statuses.find((status) => status.status_id === form.status_id)?.system_key === 'cancelled'

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateDeal(form, isCancelled)
    setErrors(found)
    if (hasErrors(found)) {
      return
    }

    // Only a cancelled deal has a reason. The text stays in the form until saving, in case the admin changes back.
    const payload = getDealPayload(isCancelled ? form : { ...form, cancel_reason: '' })

    try {
      await updateDeal({ deal_id: deal.deal_id, ...pickChanges(getDealPayload(getDealForm(deal)), payload) }).unwrap()
      showSuccess('Deal updated')
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <RecordSummary record={deal} />
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <FormField label="Status *">
          <Select value={form.status_id} onChange={(event) => set({ status_id: Number(event.target.value) })}>
            {statuses.map((status) => {
              // With the date in the form: correcting a wrong one makes "Cancelled" possible at once.
              const block = getDealStatusBlock(deal, status, form.expires_at)

              return (
                <option key={status.status_id} value={status.status_id} disabled={block !== undefined}>
                  {block ? `${status.name} (${block})` : status.name}
                </option>
              )
            })}
          </Select>
        </FormField>
        <FormField label="Amount ($)" error={errors.amount}>
          <Input inputMode="decimal" placeholder="Such as: 150" aria-invalid={Boolean(errors.amount)} value={form.amount} onChange={(event) => set({ amount: event.target.value })} />
        </FormField>
      </div>
      {isCancelled && (
        <FormField label="Why was it cancelled? *" error={errors.cancel_reason}>
          <Textarea rows={2} aria-invalid={Boolean(errors.cancel_reason)} value={form.cancel_reason} onChange={(event) => set({ cancel_reason: event.target.value })} />
        </FormField>
      )}
      <FormField label="Expiry date">
        <Input type="date" className="sm:max-w-56" value={form.expires_at} onChange={(event) => set({ expires_at: event.target.value })} />
        <span className="mt-1 block text-sm text-muted">Such as the end of the insurance. You get a reminder 30 and 7 days before.</span>
      </FormField>
      <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={form.is_invoice_sent} onChange={(event) => set({ is_invoice_sent: event.target.checked })} className="size-4 accent-primary" />
        Invoice sent
        {deal.is_invoice_sent && form.is_invoice_sent && <span className="text-muted">on {formatLocalDay(deal.invoice_sent_at)}</span>}
      </label>
      <FormField label="Notes" error={errors.notes}>
        <Textarea aria-invalid={Boolean(errors.notes)} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
      </FormField>
      <FormActions isSaving={isSaving} onCancel={onClose} />
    </form>
  )
}
