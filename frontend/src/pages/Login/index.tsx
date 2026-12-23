import { Car, Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  extractCurrentAdmin,
  useLoginMutation,
  useMeQuery,
} from '../../clients/authApi'
import { getErrorMessage, getValidationErrors } from '../../store'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const { data: meData, isError: isMeError } = useMeQuery()
  const [login, { isLoading }] = useLoginMutation()

  const currentAdmin = !isMeError ? extractCurrentAdmin(meData) : null
  if (currentAdmin) {
    return <Navigate to="/clients" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setFieldErrors({})

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both your email and password.')
      return
    }

    try {
      // Remove any legacy bearer token so requests authenticate strictly via Sanctum cookie.
      localStorage.removeItem('token')
      await fetch('/sanctum/csrf-cookie', { credentials: 'include' })
      await login({ email: trimmedEmail, password }).unwrap()

      navigate('/clients', { replace: true })
    } catch (err) {
      const validation = getValidationErrors(err)
      setFieldErrors(validation)
      setErrorMsg(getErrorMessage(err))
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white px-8 py-9 shadow-lg shadow-slate-900/5">
        <div className="mb-7 text-center">
          <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 text-white">
            <Car size={22} strokeWidth={2.2} />
          </span>
          <h1 className="mb-1 text-2xl font-bold text-slate-900">AutoCRM</h1>
          <p className="text-sm text-slate-500">
            Sign in to manage your clients, vehicles &amp; reminders
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-100 px-3.5 py-2.5 text-sm text-red-600">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-slate-800">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="admin@autocrm.com"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            {fieldErrors.email && (
              <span className="text-xs text-red-500">{fieldErrors.email}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-slate-800">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-3.5 pr-12 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-3 focus:ring-blue-500/15"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-2.5 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="text-xs text-red-500">{fieldErrors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 w-full rounded-lg bg-blue-500 py-3 text-sm font-semibold text-white hover:bg-blue-600 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed transition-colors"
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
