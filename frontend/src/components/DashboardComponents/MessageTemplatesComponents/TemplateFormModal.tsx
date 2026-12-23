import { useState, type FormEvent } from 'react'
import { useCreateMessageTemplateMutation, useUpdateMessageTemplateMutation, type MessagePurpose, type MessageTemplate, type StoreMessageTemplatePayload } from '../../../clients/messageTemplateApi'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import PurposeSelect from '../WhatsAppComponents/PurposeSelect'
import PlaceholderButtons from './PlaceholderButtons'

interface TemplateFormModalProps {
  open: boolean
  /** null = add, a template = edit it. */
  template: MessageTemplate | null
  /** The purpose a new template starts with. */
  initialPurpose?: MessagePurpose
  onClose: () => void
}

export default function TemplateFormModal({ open, ...props }: TemplateFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.template ? 'Edit Template' : 'New Message Template'}>
      <TemplateFormBody {...props} />
    </Modal>
  )
}

function TemplateFormBody({ template, initialPurpose = 'welcome', onClose }: Omit<TemplateFormModalProps, 'open'>) {
  const [form, setForm] = useState<Required<StoreMessageTemplatePayload>>({
    purpose: template?.purpose ?? initialPurpose,
    name: template?.name ?? '',
    body: template?.body ?? '',
    is_active: template?.is_active ?? true,
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [createTemplate, { isLoading: isCreating }] = useCreateMessageTemplateMutation()
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateMessageTemplateMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    const values = { ...form, name: form.name.trim(), body: form.body.trim() }

    try {
      if (template) {
        await updateTemplate({ message_template_id: template.message_template_id, ...values }).unwrap()
      } else {
        await createTemplate(values).unwrap()
      }
      onClose()
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormError message={errorMessage} />
      <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
        <FormField label="Purpose *" error={fieldErrors.purpose}>
          <PurposeSelect value={form.purpose} onChange={(purpose) => setForm({ ...form, purpose })} />
        </FormField>
        <FormField label="Template Name *" error={fieldErrors.name}>
          <Input required maxLength={100} placeholder="Welcome New Client" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </FormField>
      </div>
      <FormField label="Message Body *" error={fieldErrors.body}>
        <Textarea required rows={4} placeholder="Hello {client_name}, thank you for choosing AutoCRM..." value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
      </FormField>
      <PlaceholderButtons onInsert={(placeholder) => setForm({ ...form, body: form.body ? `${form.body} ${placeholder}` : placeholder })} />
      <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input type="checkbox" className="size-4 accent-primary" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />
        Active (available when sending WhatsApp messages)
      </label>
      <FormActions isSaving={isCreating || isUpdating} saveLabel="Save Template" onCancel={onClose} />
    </form>
  )
}
