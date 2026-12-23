import { Suspense, useCallback, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import Footer from './Footer'
import Loader from '../common/Loader'
import { extractCurrentAdmin, useLogoutMutation, useMeQuery } from '../../clients/authApi'
import { useGetAdminNotificationsQuery } from '../../clients/adminNotificationApi'
import { api } from '../../store'

export default function MainLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const dispatch = useDispatch()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false)
  const closePhoneMenu = useCallback(() => setPhoneMenuOpen(false), [])

  const { data: meData, isLoading, isError } = useMeQuery()
  const currentAdmin = !isError ? extractCurrentAdmin(meData) : null

  const { data: unreadData } = useGetAdminNotificationsQuery(
    { unread: true },
    { skip: !currentAdmin, pollingInterval: 30000 }
  )
  const [logout] = useLogoutMutation()

  if (isLoading) {
    return <Loader layout="screen" label="Checking session..." />
  }

  if (isError || !currentAdmin) {
    return <Navigate to="/login" replace />
  }

  const adminName = currentAdmin.name ?? 'Admin'
  const unreadCount = unreadData?.meta.total ?? 0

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
          unreadCount={unreadCount}
          adminName={adminName}
          onLogout={handleLogout}
          onOpenMenu={() => {
            // On a phone the menu always shows its names, not only the icons.
            setSidebarCollapsed(false)
            setPhoneMenuOpen(true)
          }}
        />

        <main className="flex-1 w-full max-w-[1300px] mx-auto p-6">
          {/* While a page's file downloads, the menu stays visible. Without the key, the previous page would stay instead. */}
          <Suspense key={pathname} fallback={<Loader layout="page" />}>
            <Outlet />
          </Suspense>
        </main>

        <Footer />
      </div>
    </div>
  )
}
