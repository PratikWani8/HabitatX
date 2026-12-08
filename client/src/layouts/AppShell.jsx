import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Rocket,
  Grid,
  Box,
  ShieldCheck,
  Bot,
  GitCompare,
  FileText,
  FolderKanban,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuthStore } from '../store/authStore';

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Missions', to: '/missions', icon: Rocket },
  { label: 'Habitat Designer', to: '/editor', icon: Grid },
  { label: '3D Visualization', to: '/viewer-3d', icon: Box },
  { label: 'Validation Center', to: '/validation', icon: ShieldCheck },
  { label: 'AI Assistant', to: '/assistant', icon: Bot },
  { label: 'Comparisons', to: '/comparisons', icon: GitCompare },
  { label: 'Reports', to: '/reports', icon: FileText },
  { label: 'Saved Projects', to: '/projects', icon: FolderKanban },
];

export function AppShell({ children, workspaceTitle = 'Mission Control Workspace', alerts = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef(null);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setNotifOpen(false);
      }
    };
    const onMouseDown = (e) => {
      if (notifOpen && notifContainerRef.current && !notifContainerRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [notifOpen]);

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  return (
    <div className="flex min-h-screen bg-[#050505] text-[#F5F5F5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:border focus:border-[#00D9FF] focus:bg-[#050505] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-[#00D9FF]"
      >
        Skip to main content
      </a>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="app-sidebar"
        aria-label="Workspace Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#242424] bg-[#0A0A0A] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#242424] px-4">
          <Link to="/dashboard" aria-label="HABITATX Dashboard Home" className="rounded">
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[#929292] hover:bg-[#151515] hover:text-[#F5F5F5] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#242424] px-4 py-2.5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-[#858585] uppercase">
            Telemetry Link
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#929292]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#20C997]" />
            <span>ENGINE NOMINAL</span>
          </div>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 rounded px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border border-[#00D9FF]/30 bg-[#00D9FF]/10 text-[#00D9FF]'
                      : 'border border-transparent text-[#929292] hover:border-[#242424] hover:bg-[#101010] hover:text-[#F5F5F5]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#242424] p-2.5 space-y-1">
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border border-[#00D9FF]/30 bg-[#00D9FF]/10 text-[#00D9FF]'
                  : 'border border-transparent text-[#929292] hover:border-[#242424] hover:bg-[#101010] hover:text-[#F5F5F5]'
              }`
            }
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-xs font-medium text-[#929292] transition-colors hover:bg-[#151515] hover:text-[#FF4D4D]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#242424] bg-[#0A0A0A]/95 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5] lg:hidden"
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#929292] min-w-0">
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider text-[#858585]">
                WORKSPACE
              </span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[#858585]" />
              <span className="truncate font-display text-sm font-semibold text-[#F5F5F5]">
                {workspaceTitle || currentNav?.label || 'HABITATX'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/missions/new"
              className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-3 py-1.5 text-xs font-medium text-[#00D9FF] transition-colors hover:bg-[#00D9FF]/20"
            >
              <span>+ New Mission</span>
            </Link>

            {/* Notifications */}
            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#929292] hover:border-[#3A3A3A] hover:text-[#F5F5F5]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F5B942]" />
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Engineering Alerts"
                  className="absolute right-0 mt-2 w-80 rounded border border-[#242424] bg-[#101010] p-3 shadow-2xl z-50"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-[#242424] pb-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#F5F5F5]">
                      Engineering Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#858585] hover:text-[#F5F5F5]"
                    >
                      Close
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#858585]">
                      No active validation alerts.
                    </p>
                  ) : (
                    <div className="max-h-60 space-y-2 overflow-y-auto">
                      {alerts.slice(0, 5).map((a) => (
                        <div
                          key={a.id}
                          className="rounded border border-[#242424] bg-[#151515] p-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-[#F5F5F5]">{a.layoutName}</span>
                            <span
                              className={`font-mono text-[10px] uppercase ${
                                a.severity === 'critical' ? 'text-[#FF4D4D]' : 'text-[#F5B942]'
                              }`}
                            >
                              {a.severity}
                            </span>
                          </div>
                          <p className="mt-1 text-[#929292] line-clamp-2">{a.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Settings quick link */}
            <Link
              to="/settings"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#929292] hover:border-[#3A3A3A] hover:text-[#F5F5F5]"
              aria-label="User Settings"
            >
              <Settings className="h-4 w-4" />
            </Link>

            {/* User Profile Pill */}
            <Link
              to="/settings"
              className="flex items-center gap-2 rounded border border-[#242424] bg-[#101010] px-2.5 py-1 hover:border-[#3A3A3A]"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded bg-[#00D9FF]/15 font-mono text-xs font-semibold text-[#00D9FF]">
                {(user?.name || 'E').slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-medium text-[#F5F5F5]">
                  {user?.name || 'Engineer'}
                </span>
                <span className="font-mono text-[10px] text-[#858585]">
                  {user?.organization || 'Mission Architect'}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
