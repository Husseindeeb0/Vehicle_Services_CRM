import { Bell, LogOut, Menu, User } from 'lucide-react'
import { Link } from 'react-router-dom'

interface HeaderProps {
  unreadCount?: number
  adminName?: string
  onLogout?: () => void
  /** Phones only: opens the hidden sidebar. */
  onOpenMenu: () => void
}

export default function Header({
  unreadCount = 0,
  adminName = 'Admin',
  onLogout,
  onOpenMenu,
}: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 shadow-sm px-4 md:px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2 md:gap-4">
        <button
          type="button"
          onClick={onOpenMenu}
          className="md:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <span className="text-base font-semibold text-slate-900">Dashboard</span>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <Link
          to="/reminders"
          className="relative w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          title="Notifications & Reminders"
          aria-label="Notifications"
        >
          <Bell size={18} strokeWidth={2} />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none min-w-[17px] text-center">
              {unreadCount}
            </span>
          )}
        </Link>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 px-3 py-1.5 bg-slate-100 rounded-full">
          <User size={14} strokeWidth={2} />
          <span>{adminName}</span>
        </span>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm font-medium cursor-pointer hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors"
        >
          <LogOut size={14} strokeWidth={2} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  )
}
