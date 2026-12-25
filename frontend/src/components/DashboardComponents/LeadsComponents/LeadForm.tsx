import { useState, type FormEvent } from 'react'
import { useCreateLeadMutation, useUpdateLeadMutation } from '../../../clients/leadApi'
import { useGetSubServiceOptionsInfiniteQuery } from '../../../clients/serviceApi'
import { showError, showSuccess } from '../../../helpers/alerts'
import { getLeadForm, getLeadPayload } from '../../../helpers/leadForm'
import { pickChanges } from '../../../helpers/pickChanges'
import { getErrorMessage } from '../../../store'
import type { Lead } from '../../../types/leadTypes'
import type { Status } from '../../../types/statusTypes'
import { validateLead, type LeadForm as LeadFormValues } from '../../../validators/leadValidator'
import { hasErrors, type FormErrors } from '../../../validators/sharedValidator'
import FormActions from '../../common/FormActions'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Textarea from '../../common/Textarea'
import ClientSelect from '../ClientsComponents/ClientSelect'
import VehicleSelect from '../ClientsComponents/VehicleSelect'
import LossReasonSelect from '../LossReasonsComponents/LossReasonSelect'
import ServiceSelect from '../ServiceCatalogComponents/ServiceSelect'
import SubServiceSelect from '../ServiceCatalogComponents/SubServiceSelect'
import StatusSelect from '../StatusesComponents/StatusSelect'

interface LeadFormProps {
  /** null = add, a lead = edit it. */
  lead: Lead | null
  statuses: Status[]
  onClose: () => void
}

/** Adds or edits an open or lost lead. A won one has WonLeadForm. */
export default function LeadForm({ lead, statuses, onClose }: LeadFormProps) {
  const defaultStatusId = statuses.find((status) => status.is_default)?.status_id ?? null
  const [form, setForm] = useState<LeadFormValues>(() => getLeadForm(lead, defaultStatusId))
  const [errors, setErrors] = useState<FormErrors<LeadFormValues>>({})
  const [createLead, { isLoading: isCreating }] = useCreateLeadMutation()
  const [updateLead, { isLoading: isUpdating }] = useUpdateLeadMutation()
  const serviceId = form.service?.service_id
  // The dropdown's own first page: it also says whether the service has any. currentData, not data: the answer for the
  // previous service must not stay while the new one loads.
  const { currentData: subServices } = useGetSubServiceOptionsInfiniteQuery({ service_id: serviceId ?? 0, search: '' }, { skip: serviceId === undefined })

  const set = (values: Partial<LeadFormValues>) => setForm({ ...form, ...values })
  const isLostStatus = (statusId: number | null) => statuses.find((status) => status.status_id === statusId)?.system_key === 'lost'
  const isLost = isLostStatus(form.status_id)
  const hasSubServices = (subServices?.pages[0].meta.total ?? 0) > 0
  // As in the backend: an old lead without a sub-service can still be edited after its service got some.
  const isOldWithoutOne = lead !== null && lead.sub_service === null && lead.service.service_id === serviceId
  const needsSubService = hasSubServices && !isOldWithoutOne

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateLead(form, { isLost, needsSubService })
    setErrors(found)
    if (hasErrors(found) || !form.client || !form.service || form.status_id === null) {
      return
    }

    const payload = getLeadPayload(form, form.service.service_id, form.status_id)

    try {
      if (lead) {
        const saved = getLeadPayload(getLeadForm(lead, null), lead.service.service_id, lead.status.status_id)
        await updateLead({ lead_id: lead.lead_id, ...pickChanges(saved, payload) }).unwrap()
      } else {
        await createLead({ client_id: form.client.client_id, ...payload }).unwrap()
      }
      showSuccess(lead ? 'Lead updated' : 'Lead added')
      onClose()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <FormField label="Client *" error={errors.client} isGroup>
          {lead ? (
            <p className="py-2 text-sm">
              {lead.client.full_name} ({lead.client.phone})
            </p>
          ) : (
            // Another client has other vehicles.
            <ClientSelect value={form.client} onChange={(client) => set({ client, vehicle: null })} />
          )}
        </FormField>
        <FormField label="Vehicle" isGroup>
          <VehicleSelect clientId={form.client?.client_id ?? null} value={form.vehicle} onChange={(vehicle) => set({ vehicle })} />
        </FormField>

        <FormField label="Service *" error={errors.service} isGroup>
          {/* Another service has other sub-services, and its own loss reasons. */}
          <ServiceSelect value={form.service} onlyActive onChange={(chosen) => set({ service: chosen, sub_service: null, loss_reason: null })} />
        </FormField>
        {/* Also for the inactive one that this lead already has. */}
        {serviceId !== undefined && (hasSubServices || form.sub_service) && (
          <FormField label={needsSubService ? 'Sub-service *' : 'Sub-service'} error={errors.sub_service} isGroup>
            <SubServiceSelect serviceId={serviceId} value={form.sub_service} noneText={needsSubService ? undefined : 'No sub-service'} onChange={(subService) => set({ sub_service: subService })} />
          </FormField>
        )}

        <FormField label="Status *" error={errors.status_id}>
          {/* Without won: a lead is won only by converting it to a deal. */}
          <StatusSelect
            options={statuses.filter((status) => status.system_key !== 'won')}
            value={form.status_id}
            emptyLabel="Select a status..."
            onChange={(statusId) => set({ status_id: statusId, loss_reason: isLostStatus(statusId) ? form.loss_reason : null })}
          />
        </FormField>
        {isLost && (
          <FormField label="Why was it lost? *" error={errors.loss_reason} isGroup>
            <LossReasonSelect serviceId={serviceId} value={form.loss_reason} onChange={(lossReason) => set({ loss_reason: lossReason })} />
          </FormField>
        )}

        <FormField label="Amount ($)" error={errors.amount}>
          <Input inputMode="decimal" placeholder="Such as: 150" aria-invalid={Boolean(errors.amount)} value={form.amount} onChange={(event) => set({ amount: event.target.value })} />
        </FormField>
        <FormField label="Due date">
          <Input type="date" value={form.due_date} onChange={(event) => set({ due_date: event.target.value })} />
          <span className="mt-1 block text-sm text-muted">The last day to finish this lead: convert it to a deal, or mark it as lost. After this day, an open lead is shown as overdue.</span>
        </FormField>
      </div>
      <FormField label="Notes" error={errors.notes}>
        <Textarea aria-invalid={Boolean(errors.notes)} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
      </FormField>
      <FormActions isSaving={isCreating || isUpdating} onCancel={onClose} />
    </form>
  )
}
