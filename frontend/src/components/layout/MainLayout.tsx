import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';

export default function MainLayout() {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    return (
        <div className="app-shell">
            <Sidebar
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed((prev) => !prev)}
            />

            <div className="main-wrapper">
                <Header unreadCount={0} adminName="Admin" onLogout={handleLogout} />

                <main className="main-content">
                    <Outlet />
                </main>

                <Footer />
            </div>
        </div>
    );
}