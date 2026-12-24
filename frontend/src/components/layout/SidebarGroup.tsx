import { useEffect, useRef, useState } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

interface SidebarGroupProps {
  label: string
  icon: LucideIcon
  /** The start of the addresses of its pages, such as "/reports". */
  path: string
  links: { to: string; label: string }[]
  collapsed: boolean
  /** The sidebar shows only icons, so it opens first to make room for the links. */
  onExpandSidebar: () => void
  /** A link was chosen. */
  onNavigate: () => void
}

/** A title in the sidebar that opens the links of several pages. It is not a page itself. */
export default function SidebarGroup({ label, icon: Icon, path, links, collapsed, onExpandSidebar, onNavigate }: SidebarGroupProps) {
  const isInside = useLocation().pathname.startsWith(`${path}/`)
  const [isOpen, setIsOpen] = useState(isInside)
  const showsLinks = isOpen && !collapsed
  const linksRef = useRef<HTMLDivElement>(null)

  // On a low screen the links open below the visible part of the list.
  useEffect(() => {
    if (showsLinks) {
      linksRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [showsLinks])

  const handleClick = () => {
    if (collapsed) {
      onExpandSidebar()
      setIsOpen(true)
    } else {
      setIsOpen(!isOpen)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={showsLinks}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        onClick={handleClick}
        className={[
          'flex cursor-pointer items-center rounded-lg text-sm font-medium whitespace-nowrap transition-colors hover:bg-slate-800 hover:text-white',
          collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5',
          // While its links are hidden, it shows that the open page is inside.
          isInside && !showsLinks ? 'bg-blue-500/15 text-blue-400' : 'text-slate-300',
        ].join(' ')}
      >
        <span className="inline-flex w-5 shrink-0 items-center justify-center">
          <Icon size={18} strokeWidth={2} />
        </span>
        {!collapsed && (
          <>
            <span>{label}</span>
            <ChevronDown aria-hidden size={16} className={`ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>
      {showsLinks && (
        <div ref={linksRef} className="ml-5.5 flex flex-col gap-1 border-l border-slate-700 pl-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'bg-blue-500/15 text-blue-400' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
    </>
  )
}
