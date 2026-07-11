import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Settings, LogOut, Layers, Menu } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { cn } from '../utils/cn';

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    localStorage.removeItem('token');
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  const sidebarContent = (isMobile = false) => {
    const showLabels = isMobile || sidebarOpen;

    return (
    <>
      <div className="h-16 flex items-center justify-center border-b border-slate-200 dark:border-slate-800">
        <Layers className="h-8 w-8 text-emerald-600" />
        {showLabels && <span className="ml-2 text-xl font-bold text-slate-900 dark:text-white">PMS</span>}
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                onClick={isMobile ? closeMobileSidebar : undefined}
                className={({ isActive }) => cn(
                  "flex items-center px-3 py-2.5 rounded-md font-medium transition-colors",
                  isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/50"
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {showLabels && <span className="ml-3">{item.name}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center">
          <div className="h-9 w-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold dark:bg-emerald-900/30 dark:text-emerald-400">
            {user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          {showLabels && (
            <div className="ml-3 overflow-hidden">
              <p className="text-sm font-medium text-slate-900 truncate dark:text-white">{user?.username}</p>
              <p className="text-xs text-slate-500 truncate dark:text-slate-400">{user?.email}</p>
            </div>
          )}
        </div>
        <button
          onClick={handleLogout}
          className={cn(
            "mt-4 flex w-full items-center text-sm font-medium text-slate-600 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors",
            !showLabels && "justify-center"
          )}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {showLabels && <span className="ml-3">Sign Out</span>}
        </button>
      </div>
    </>
    );
  };

  return (
    <div className="flex min-h-dvh overflow-x-hidden bg-slate-50 dark:bg-slate-950">
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar Desktop */}
      <aside 
        className={cn(
          "hidden md:flex flex-col bg-white border-r border-slate-200 dark:bg-slate-900 dark:border-slate-800 transition-all duration-300",
          sidebarOpen ? "w-64" : "w-20"
        )}
      >
        {sidebarContent()}
      </aside>

      {/* Sidebar Mobile */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white border-r border-slate-200 shadow-2xl transition-transform duration-300 dark:bg-slate-900 dark:border-slate-800 md:hidden",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent(true)}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 min-h-dvh flex-col">
        <header className="h-16 shrink-0 bg-white border-b border-slate-200 flex items-center justify-between px-4 dark:bg-slate-900 dark:border-slate-800">
          <button
            onClick={() => setMobileSidebarOpen((open) => !open)}
            className="p-2 rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:hidden"
            aria-label="Open sidebar"
            aria-expanded={mobileSidebarOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            onClick={toggleSidebar}
            className="hidden p-2 rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 md:inline-flex"
            aria-label="Toggle desktop sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
