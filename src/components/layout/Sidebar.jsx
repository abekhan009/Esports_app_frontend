import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, List, Users, BarChart3,
  Settings, LogOut, Trophy, Menu, X, Eye,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useState } from 'react';

// Admin nav — full access
const ADMIN_NAV = [
  { to: '/dashboard',    label: 'Dashboard',      icon: LayoutDashboard },
  { to: '/sessions',     label: 'Session History', icon: List },
  { to: '/sessions/add', label: 'Add Session',     icon: Trophy },
  { to: '/sponsors',     label: 'Sponsors',        icon: Users },
  { to: '/reports',      label: 'Monthly Reports', icon: BarChart3 },
  { to: '/settings',     label: 'Settings',        icon: Settings },
];

// Viewer nav — read-only pages only
const USER_NAV = [
  { to: '/viewer',          label: 'Dashboard',      icon: LayoutDashboard },
  { to: '/viewer/sessions', label: 'Session History', icon: List },
  { to: '/viewer/sponsors', label: 'Sponsors',        icon: Users },
  { to: '/viewer/reports',  label: 'Reports',         icon: BarChart3 },
];

export default function Sidebar() {
  const { logoutUser, user } = useAuth();
  const navigate             = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const NAV     = isAdmin ? ADMIN_NAV : USER_NAV;

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const NavItems = () => (
    <>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/viewer'} // exact match for viewer root
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? isAdmin
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-700 hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </NavLink>
      ))}
    </>
  );

  const roleBadge = isAdmin ? (
    <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-medium">Admin</span>
  ) : (
    <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
      <Eye className="h-3 w-3" /> Viewer
    </span>
  );

  return (
    <>
      {/* ── Mobile top bar ───────────────────────────────────────────── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-blue-400" />
          <span className="font-bold text-white text-sm">Esports Tracker</span>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="text-slate-300 hover:text-white p-1">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* ── Mobile drawer ────────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-20 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 bg-slate-800 h-full pt-16 flex flex-col">
            <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
              <NavItems />
            </nav>
            <div className="px-3 py-4 border-t border-slate-700">
              <div className="px-4 py-2 mb-2">
                <div className="flex items-center gap-2 mb-1">{roleBadge}</div>
                <p className="text-xs text-slate-300 truncate font-medium">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-red-600/20 hover:text-red-400 transition-colors"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Desktop sidebar ──────────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 bg-slate-800 border-r border-slate-700 h-screen sticky top-0 shrink-0">

        {/* Logo */}
        <div className="px-5 py-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className={`p-1.5 rounded-lg ${isAdmin ? 'bg-blue-600' : 'bg-indigo-600'}`}>
              <Trophy className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm leading-tight">Esports Tracker</p>
              <p className="text-xs text-slate-400">Income Management</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          <NavItems />
        </nav>

        {/* User info + logout */}
        <div className="px-3 py-4 border-t border-slate-700">
          <div className="px-4 py-2 mb-1">
            <div className="flex items-center gap-2 mb-1">{roleBadge}</div>
            <p className="text-xs font-medium text-slate-300 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-red-600/20 hover:text-red-400 transition-colors"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>
    </>
  );
}
