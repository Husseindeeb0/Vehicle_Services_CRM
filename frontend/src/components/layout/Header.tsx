import { Link } from 'react-router-dom';

interface HeaderProps {
    unreadCount?: number;
    adminName?: string;
    onLogout?: () => void;
}

export default function Header({
    unreadCount = 0,
    adminName = 'Admin',
    onLogout,
}: HeaderProps) {
    return (
        <header className="app-header">
            <div className="header-left">
                <span className="header-title">Dashboard</span>
            </div>

            <div className="header-right">
                <Link
                    to="/reminders"
                    className="notification-bell"
                    title="Notifications"
                >
                    🔔
                    {unreadCount > 0 && (
                        <span className="notification-badge">{unreadCount}</span>
                    )}
                </Link>

                <span className="admin-pill">{adminName}</span>

                <button type="button" onClick={onLogout} className="btn-logout">
                    Logout
                </button>
            </div>
        </header>
    );
}