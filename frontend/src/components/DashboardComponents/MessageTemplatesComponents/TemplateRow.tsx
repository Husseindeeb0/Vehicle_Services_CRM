import { Pencil, Trash2 } from 'lucide-react'
import { useDeleteMessageTemplateMutation, type MessageTemplate } from '../../../clients/messageTemplateApi'
import { getErrorMessage } from '../../../store'
import { confirmAction, showError } from '../../../helpers/alerts'
import Button from '../../common/Button'

export default function TemplateRow({ template, onEdit }: { template: MessageTemplate; onEdit: () => void }) {
  const [deleteTemplate] = useDeleteMessageTemplateMutation()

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
      <td className="max-w-105 min-w-60 px-4 py-3.5 text-xs whitespace-pre-wrap">{template.body}</td>
      <td className="px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="small" onClick={onEdit}>
            <Pencil size={13} /> Edit
          </Button>
          {/* The backend refuses to delete the fixed templates, so it is not offered. */}
          {!template.system_key && (
            <Button variant="dangerSoft" size="small" onClick={handleDelete}>
              <Trash2 size={13} /> Delete
            </Button>
          )}
        </div>
      </td>
    </tr>
  )
}
