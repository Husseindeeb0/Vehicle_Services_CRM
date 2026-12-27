import { useState, type FormEvent } from 'react'
import { useCreateMessageTemplateMutation, useUpdateMessageTemplateMutation, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { useIdempotencyKey } from '../../../hooks/useIdempotencyKey'
import { getErrorMessage, getValidationErrors } from '../../../store'
import FormActions from '../../common/FormActions'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'
import Modal from '../../common/Modal'
import Textarea from '../../common/Textarea'
import PlaceholderButtons from './PlaceholderButtons'

interface TemplateFormModalProps {
  open: boolean
  /** null = add, a template = edit it. */
  template: MessageTemplate | null
  onClose: () => void
}

export default function TemplateFormModal({ open, ...props }: TemplateFormModalProps) {
  return (
    <Modal open={open} onClose={props.onClose} title={props.template ? 'Edit Template' : 'New Message Template'}>
      <TemplateFormBody {...props} />
    </Modal>
  )
}

function TemplateFormBody({ template, onClose }: Omit<TemplateFormModalProps, 'open'>) {
  const [name, setName] = useState(template?.name ?? '')
  const [body, setBody] = useState(template?.body ?? '')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const idempotencyKey = useIdempotencyKey()
  const [createTemplate, { isLoading: isCreating }] = useCreateMessageTemplateMutation()
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateMessageTemplateMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    const values = { name: name.trim(), body: body.trim() }

    try {
      if (template) {
        await updateTemplate({ message_template_id: template.message_template_id, ...values }).unwrap()
      } else {
        await createTemplate({ idempotency_key: idempotencyKey, ...values }).unwrap()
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
      <FormField label="Template Name *" error={fieldErrors.name}>
        <Input required maxLength={100} placeholder="Welcome New Client" value={name} onChange={(event) => setName(event.target.value)} />
      </FormField>
      <FormField label="Message Body *" error={fieldErrors.body}>
        <Textarea required maxLength={2000} rows={4} placeholder="Hello {client_name}, thank you for choosing AutoCRM..." value={body} onChange={(event) => setBody(event.target.value)} />
      </FormField>
      <PlaceholderButtons onInsert={(placeholder) => setBody((prev) => (prev ? `${prev} ${placeholder}` : placeholder))} />
      <FormActions isSaving={isCreating || isUpdating} saveLabel="Save Template" onCancel={onClose} />
    </form>
  )
}
