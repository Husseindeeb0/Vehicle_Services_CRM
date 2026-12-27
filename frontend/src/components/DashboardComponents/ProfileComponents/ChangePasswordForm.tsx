import { useState, type FormEvent } from 'react'
import { useChangePasswordMutation } from '../../../clients/authApi'
import { showSuccess } from '../../../helpers/alerts'
import { getErrorMessage, getValidationErrors } from '../../../store'
import Button from '../../common/Button'
import FormError from '../../common/FormError'
import FormField from '../../common/FormField'
import Input from '../../common/Input'

const EMPTY_FORM = { current_password: '', password: '', password_confirmation: '' }

export default function ChangePasswordForm() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [changePassword, { isLoading }] = useChangePasswordMutation()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})

    try {
      await changePassword(form).unwrap()
      setForm(EMPTY_FORM)
      showSuccess('Password changed')
    } catch (error) {
      setFieldErrors(getValidationErrors(error))
      setErrorMessage(getErrorMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">Change password</h2>
      <FormError message={errorMessage} />
      <FormField label="Current password *" error={fieldErrors.current_password}>
        <Input
          type="password"
          required
          autoComplete="current-password"
          value={form.current_password}
          onChange={(event) => setForm({ ...form, current_password: event.target.value })}
        />
      </FormField>
      <FormField label="New password *" error={fieldErrors.password}>
        <Input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        <span className="mt-1 block text-sm text-muted">At least 8 characters. Your other devices are logged out.</span>
      </FormField>
      <FormField label="Repeat the new password *" error={fieldErrors.password_confirmation}>
        <Input
          type="password"
          required
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={(event) => setForm({ ...form, password_confirmation: event.target.value })}
        />
      </FormField>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Saving...' : 'Change password'}
      </Button>
    </form>
  )
}
