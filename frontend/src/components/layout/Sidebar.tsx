import {
  Briefcase,
  Car,
  ChevronsLeft,
  ChevronsRight,
  CircleUser,
  Clock,
  FileText,
  MessageSquare,
  Tags,
  Target,
  TrendingDown,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useLockPageScroll } from '../../hooks/useLockPageScroll'
import SidebarGroup from './SidebarGroup'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  /** Phones only: there the sidebar is hidden and opens over the page. */
  isOpenOnPhone: boolean
  onClose: () => void
}

interface SidebarLinkItem {
  to: string
  label: string
  icon: LucideIcon
}

const mainLinks: SidebarLinkItem[] = [
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/leads', label: 'Leads', icon: Target },
  { to: '/deals', label: 'Deals', icon: Briefcase },
  { to: '/reminders', label: 'Reminders', icon: Clock },
]

/** One page per report. */
const reportLinks = [
  { to: '/reports/clients', label: 'Clients' },
  { to: '/reports/deals', label: 'Deals' },
  { to: '/reports/services', label: 'Services' },
]

const settingsLinks: SidebarLinkItem[] = [
  { to: '/settings/statuses', label: 'Statuses', icon: Tags },
  { to: '/settings/services', label: 'Services', icon: Wrench },
  { to: '/settings/loss-reasons', label: 'Loss Reasons', icon: TrendingDown },
  { to: '/settings/message-templates', label: 'Templates', icon: MessageSquare },
]

export default function Sidebar({ collapsed, onToggle, isOpenOnPhone, onClose }: SidebarProps) {
  useLockPageScroll(isOpenOnPhone)

  useEffect(() => {
    if (!isOpenOnPhone) {
      return
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    // Such as a tablet that is turned: the sidebar is then part of the page, and the page must scroll again.
    const wideScreen = window.matchMedia('(min-width: 48rem)')
    document.addEventListener('keydown', closeOnEscape)
    wideScreen.addEventListener('change', onClose)

    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      wideScreen.removeEventListener('change', onClose)
    }
  }, [isOpenOnPhone, onClose])

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex items-center rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
      collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5',
      isActive
        ? 'bg-blue-500/15 text-blue-400'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white',
    ].join(' ')

  return (
    <>
      {isOpenOnPhone && <div className="fixed inset-0 z-30 bg-slate-900/50 md:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed top-0 left-0 z-40 h-dvh shrink-0 bg-slate-900 text-slate-300 flex flex-col transition-all duration-200 md:visible md:sticky md:z-auto md:translate-x-0 ${
          isOpenOnPhone ? 'translate-x-0' : 'invisible -translate-x-full'
        } ${collapsed ? 'w-[72px]' : 'w-[240px]'}`}
      >
        <div className={`h-16 flex items-center px-4 border-b border-slate-800 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          {/* The closed sidebar has room for the open button only. */}
          {!collapsed && (
            <Link
              to="/clients"
              onClick={onClose}
              className="flex items-center gap-2.5 font-bold text-lg text-white whitespace-nowrap overflow-hidden"
            >
              <span className="w-8 h-8 rounded-lg bg-blue-500 text-white inline-flex items-center justify-center shrink-0">
                <Car size={18} strokeWidth={2.2} />
              </span>
              <span>AutoCRM</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onToggle}
            className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-blue-500 hidden md:inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-md text-slate-300 hover:text-white inline-flex md:hidden items-center justify-center shrink-0 cursor-pointer transition-colors"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* On a low screen only the main links scroll, and the settings stay visible. The nav scrolls only when even that does not fit. */}
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain py-4 [--scrollbar:var(--color-slate-700)] [--scrollbar-hover:var(--color-slate-600)]">
          {/* With a mouse, the scrollbar's place is part of the right space, so the links keep their width when it appears. */}
          <div className="flex min-h-32 flex-col gap-1 overflow-y-auto px-3 [@media(min-height:28rem)]:overscroll-contain pointer-fine:pr-0.5 pointer-fine:[scrollbar-gutter:stable]">
            {!collapsed && (
              <div className="shrink-0 text-[11px] uppercase tracking-wider text-slate-500 px-2.5 pt-2 pb-1 whitespace-nowrap overflow-hidden">
                Main
              </div>
            )}
            {mainLinks.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={linkClass}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="w-5 inline-flex items-center justify-center shrink-0">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              )
            })}
            <SidebarGroup label="Reports" icon={FileText} path="/reports" links={reportLinks} collapsed={collapsed} onExpandSidebar={onToggle} onNavigate={onClose} />
          </div>

          <div className="flex shrink-0 flex-col gap-1 px-3">
            {!collapsed && (
              <div className="shrink-0 text-[11px] uppercase tracking-wider text-slate-500 px-2.5 pt-4 pb-1 whitespace-nowrap overflow-hidden">
                Settings
              </div>
            )}
            {settingsLinks.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={linkClass}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="w-5 inline-flex items-center justify-center shrink-0">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              )
            })}
          </div>
        </nav>

        {/* Outside the list of pages, so it always stays at the bottom. */}
        <div className="flex shrink-0 flex-col border-t border-slate-800 p-3">
          <NavLink to="/profile" onClick={onClose} className={linkClass} title={collapsed ? 'Profile' : undefined}>
            <span className="inline-flex w-5 shrink-0 items-center justify-center">
              <CircleUser size={18} strokeWidth={2} />
            </span>
            {!collapsed && <span>Profile</span>}
          </NavLink>
        </div>
      </aside>
    </>
  )
}
