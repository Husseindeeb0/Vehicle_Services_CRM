import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import Footer from './Footer'
import { extractCurrentAdmin, useLogoutMutation, useMeQuery } from '../../clients/authApi'
import { useGetAdminNotificationsQuery } from '../../clients/adminNotificationApi'
import { api } from '../../store'

export default function MainLayout() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const { data: meData, isLoading, isError } = useMeQuery()
  const currentAdmin = !isError ? extractCurrentAdmin(meData) : null

  const { data: unreadData } = useGetAdminNotificationsQuery(
    { unread: true },
    { skip: !currentAdmin, pollingInterval: 30000 }
  )
  const [logout] = useLogoutMutation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-8 text-center text-sm text-slate-500 shadow-sm">
          Checking session...
        </div>
      </div>
    )
  }

  if (isError || !currentAdmin) {
    return <Navigate to="/login" replace />
  }

  const adminName = currentAdmin.name ?? 'Admin'
  const unreadCount = unreadData?.data?.length ?? 0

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
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          unreadCount={unreadCount}
          adminName={adminName}
          onLogout={handleLogout}
        />

        <main className="flex-1 w-full max-w-[1300px] mx-auto p-6">
          <Outlet />
        </main>

        <Footer />
      </div>
    </div>
  )
}
