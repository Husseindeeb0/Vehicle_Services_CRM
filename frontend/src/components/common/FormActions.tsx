import Button from './Button'

interface FormActionsProps {
  isSaving: boolean
  saveLabel?: string
  onCancel: () => void
}

/** The buttons at the end of a form. */
export default function FormActions({ isSaving, saveLabel = 'Save', onCancel }: FormActionsProps) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={isSaving}>
        {isSaving ? 'Saving...' : saveLabel}
      </Button>
    </div>
  )
}
