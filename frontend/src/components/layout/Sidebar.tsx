import { Link, NavLink } from 'react-router-dom';

interface SidebarProps {
    collapsed: boolean;
    onToggle: () => void;
}

const mainLinks = [
    { to: '/clients', label: 'Clients', icon: '👥' },
    { to: '/leads', label: 'Leads', icon: '🎯' },
    { to: '/deals', label: 'Deals', icon: '💼' },
    { to: '/reminders', label: 'Reminders', icon: '⏰' },
];

const settingsLinks = [
    { to: '/settings/statuses', label: 'Statuses', icon: '🏷️' },
    { to: '/settings/services', label: 'Services', icon: '🔧' },
    { to: '/settings/loss-reasons', label: 'Loss Reasons', icon: '📉' },
    { to: '/settings/message-templates', label: 'Templates', icon: '💬' },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
    return (
        <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-header">
                <Link to="/clients" className="sidebar-logo">
                    <span className="logo-badge">A</span>
                    {!collapsed && <span>AutoCRM</span>}
                </Link>

                <button
                    type="button"
                    onClick={onToggle}
                    className="sidebar-toggle"
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {collapsed ? '»' : '«'}
                </button>
            </div>

            <nav className="sidebar-nav">
                {!collapsed && <div className="sidebar-section-title">Main</div>}
                {mainLinks.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'active' : ''}`
                        }
                        title={collapsed ? item.label : undefined}
                    >
                        <span className="sidebar-icon">{item.icon}</span>
                        {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                ))}

                {!collapsed && <div className="sidebar-section-title">Settings</div>}
                {settingsLinks.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'active' : ''}`
                        }
                        title={collapsed ? item.label : undefined}
                    >
                        <span className="sidebar-icon">{item.icon}</span>
                        {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}