import React from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import {
  Building2,
  Activity,
  FileText,
  Sliders,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const adminNav = [
  { label: 'Institutions', path: '/admin/tenants', icon: Building2 },
  { label: 'Platform health', path: '/admin/health', icon: Activity },
  { label: 'Audit log', path: '/admin/audit', icon: FileText },
  { label: 'Schema & templates', path: '/admin/schema', icon: Sliders },
];

export const AdminLayout: React.FC = () => {
  const { currentUser } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('grantstack_user');
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen flex bg-[#0F1A2E]">
      {/* Admin Sidebar */}
      <aside className="w-60 bg-[#16213A] border-r border-[#223150] flex flex-col h-screen fixed left-0 top-0 z-30">
        {/* Brand */}
        <div className="h-14 flex items-center px-5 border-b border-[#223150]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-[#0E6466] flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <span className="text-sm font-semibold text-white block leading-none">Grant Ledger</span>
              <span className="text-[10px] text-[#64748B] font-mono uppercase tracking-wider">Platform Admin</span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          <div className="px-2 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#64748B] mb-1">
            Ecosystem
          </div>
          {adminNav.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition ${
                  isActive
                    ? 'bg-[#0E6466] text-white'
                    : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'
                }`
              }
            >
              <item.icon className="w-3.5 h-3.5 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="p-3 border-t border-[#223150] bg-[#121B30] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#0E6466] text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
              <p className="text-[10px] text-[#64748B] truncate">{currentUser.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 text-[#64748B] hover:text-white rounded transition"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="pl-60 flex flex-col flex-1 min-w-0">
        <header className="h-14 bg-[#16213A] border-b border-[#223150] px-6 flex items-center justify-between sticky top-0 z-20">
          <span className="text-sm font-semibold text-white">Platform Governance</span>
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#223150] text-[#94A3B8] uppercase tracking-wider">
            Ecosystem Admin
          </span>
        </header>
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
