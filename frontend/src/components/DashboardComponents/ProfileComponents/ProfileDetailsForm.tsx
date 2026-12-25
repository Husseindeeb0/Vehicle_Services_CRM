import { useState, type FormEvent } from 'react'
import { extractCurrentAdmin, useMeQuery, useUpdateProfileMutation, type AdminUser } from '../../../clients/authApi'
import { showSuccess } from '../../../helpers/alerts'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'

/** The name and email of the logged-in admin. */
export default function ProfileDetailsForm() {
  const { data } = useMeQuery()
  const admin = extractCurrentAdmin(data)

  // The layout shows the pages only after the admin is loaded.
  return admin && <ProfileDetailsFormBody admin={admin} />
}

function ProfileDetailsFormBody({ admin }: { admin: AdminUser }) {
  const [form, setForm] = useState({ name: admin.name, email: admin.email })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [updateProfile, { isLoading }] = useUpdateProfileMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})

    try {
      await updateProfile({ name: form.name.trim(), email: form.email.trim() }).unwrap()
      showSuccess('Profile updated')
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">Your details</h2>
      <FormError message={errorMessage} />
      <FormField label="Name *" error={fieldErrors.name}>
        <Input required maxLength={191} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </FormField>
      <FormField label="Email *" error={fieldErrors.email}>
        <Input type="email" required maxLength={191} autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <span className="mt-1 block text-sm text-muted">You log in with this email.</span>
      </FormField>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Saving...' : 'Save'}
      </Button>
    </form>
  )
}
