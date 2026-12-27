import { Suspense, useCallback, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import Footer from './Footer'
import ErrorBoundary from '../common/ErrorBoundary'
import ListMessage from '../common/ListMessage'
import Loader from '../common/Loader'
import { extractCurrentAdmin, useLogoutMutation, useMeQuery } from '../../clients/authApi'
import { api, getErrorMessage, isRateLimited } from '../../store'

export default function MainLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const dispatch = useDispatch()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false)
  const closePhoneMenu = useCallback(() => setPhoneMenuOpen(false), [])

  const { data: meData, isFetching, isError, error } = useMeQuery()
  // Too many requests does not mean logged out: the admin stays.
  const mustWait = isRateLimited(error)
  const currentAdmin = !isError || mustWait ? extractCurrentAdmin(meData) : null

  const [logout] = useLogoutMutation()

  if (isFetching && !currentAdmin) {
    return <Loader layout="screen" label="Checking session..." />
  }

  if (mustWait && !currentAdmin) {
    return (
      <div className="min-h-dvh bg-page p-6">
        <ListMessage isError>{getErrorMessage(error)}</ListMessage>
      </div>
    )
  }

  if (!currentAdmin) {
    return <Navigate to="/login" replace />
  }

  const adminName = currentAdmin.name ?? 'Admin'

  const handleLogout = async () => {
    try {
      await logout().unwrap()
    } catch {
      // Clear local state even if the session has already expired on the server.
    } finally {
      localStorage.removeItem('token')
      dispatch(api.util.resetApiState())
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((prev) => !prev)}
        isOpenOnPhone={phoneMenuOpen}
        onClose={closePhoneMenu}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          adminName={adminName}
          onLogout={handleLogout}
          onOpenMenu={() => {
            // On a phone the menu always shows its names, not only the icons.
            setSidebarCollapsed(false)
            setPhoneMenuOpen(true)
          }}
        />

        <main className="flex-1 w-full max-w-[1300px] mx-auto p-6">
          {/* While a page's file downloads, or if the page crashes, the menu stays visible.
              The key starts fresh for each page. Without it, the previous page or the crash message would stay. */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<Loader layout="page" />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>

        <Footer />
      </div>
    </div>
  )
}
