import {
  Briefcase,
  Car,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  MessageSquare,
  Tags,
  Target,
  TrendingDown,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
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

const settingsLinks: SidebarLinkItem[] = [
  { to: '/settings/statuses', label: 'Statuses', icon: Tags },
  { to: '/settings/services', label: 'Services', icon: Wrench },
  { to: '/settings/loss-reasons', label: 'Loss Reasons', icon: TrendingDown },
  { to: '/settings/message-templates', label: 'Templates', icon: MessageSquare },
]

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex items-center rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
      collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5',
      isActive
        ? 'bg-blue-500/15 text-blue-400'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white',
    ].join(' ')

  return (
    <aside
      className={`sticky top-0 h-screen shrink-0 bg-slate-900 text-slate-300 flex flex-col transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
        <Link
          to="/clients"
          className="flex items-center gap-2.5 font-bold text-lg text-white whitespace-nowrap overflow-hidden"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-500 text-white inline-flex items-center justify-center shrink-0">
            <Car size={18} strokeWidth={2.2} />
          </span>
          {!collapsed && <span>AutoCRM</span>}
        </Link>

        <button
          type="button"
          onClick={onToggle}
          className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-blue-500 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto flex flex-col gap-1">
        {!collapsed && (
          <div className="text-[11px] uppercase tracking-wider text-slate-500 px-2.5 pt-2 pb-1 whitespace-nowrap overflow-hidden">
            Main
          </div>
        )}
        {mainLinks.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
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

        {!collapsed && (
          <div className="text-[11px] uppercase tracking-wider text-slate-500 px-2.5 pt-4 pb-1 whitespace-nowrap overflow-hidden">
            Settings
          </div>
        )}
        {settingsLinks.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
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
      </nav>
    </aside>
  )
}
