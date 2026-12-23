import { Pencil, Power, Trash2 } from 'lucide-react'
import { useDeleteMessageTemplateMutation, useUpdateMessageTemplateMutation, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { getErrorMessage } from '../../../store'
import { confirmAction, showError } from '../../../helpers/alerts'
import Badge from '../../common/Badge'
import Button from '../../common/Button'
import { MESSAGE_PURPOSES } from '../../../constants/messagePurposes'

export default function TemplateRow({ template, onEdit }: { template: MessageTemplate; onEdit: () => void }) {
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateMessageTemplateMutation()
  const [deleteTemplate] = useDeleteMessageTemplateMutation()
  const purpose = MESSAGE_PURPOSES[template.purpose]

  const handleToggle = async () => {
    try {
      await updateTemplate({ message_template_id: template.message_template_id, is_active: !template.is_active }).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const handleDelete = async () => {
    const confirmed = await confirmAction({
      title: 'Delete Template',
      message: `Are you sure you want to delete template "${template.name}"?`,
      confirmLabel: 'Delete Template',
    })
    if (!confirmed) {
      return
    }

    try {
      await deleteTemplate(template.message_template_id).unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-slate-50">
      <td className="px-4 py-3.5 font-bold">{template.name}</td>
      <td className="px-4 py-3.5">
        <Badge tone={purpose.tone}>{purpose.label}</Badge>
      </td>
      <td className="max-w-105 min-w-60 px-4 py-3.5 text-xs whitespace-pre-wrap">{template.body}</td>
      <td className="px-4 py-3.5">
        <Badge tone={template.is_active ? 'green' : 'gray'}>{template.is_active ? 'Active' : 'Inactive'}</Badge>
      </td>
      <td className="px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="small" disabled={isUpdating} onClick={handleToggle}>
            <Power size={13} /> {template.is_active ? 'Disable' : 'Enable'}
          </Button>
          <Button variant="secondary" size="small" onClick={onEdit}>
            <Pencil size={13} /> Edit
          </Button>
          <Button variant="dangerSoft" size="small" onClick={handleDelete}>
            <Trash2 size={13} /> Delete
          </Button>
        </div>
      </td>
    </tr>
  )
}
