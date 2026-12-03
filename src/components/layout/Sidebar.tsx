import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  ShieldCheck,
  FileText,
  Bell,
  Banknote,
  Users,
  Briefcase,
  FolderKanban,
  CheckSquare,
  LogOut,
  Award,
  BookOpen,
  Send,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NavItem {
  label: string;
  path: string;
  icon: any;
  badge?: string;
}

interface NavGroup {
  section: string;
  items: NavItem[];
}

export const Sidebar: React.FC = () => {
  const { currentUser, notifications } = useApp();
  const navigate = useNavigate();

  const isInstitution = currentUser.role === 'INSTITUTION_OFFICER';
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const notifBadge = unreadNotifications > 0 ? String(unreadNotifications) : undefined;

  const startupNav: NavGroup[] = [
    {
      section: '',
      items: [{ label: 'Dashboard', path: '/startup/dashboard', icon: LayoutDashboard }],
    },
    {
      section: 'GRANTS',
      items: [
        { label: 'My grants', path: '/startup/grants', icon: Award },
        { label: 'Grant offer', path: '/startup/grant-offer', icon: FileText },
        { label: 'Milestones', path: '/startup/milestones', icon: CheckSquare },
        { label: 'Evidence vault', path: '/startup/evidence', icon: ShieldCheck },
        { label: 'Tranche workspace', path: '/startup/tranches', badge: '3', icon: Layers },
        { label: 'Submissions', path: '/startup/submissions', icon: Send },
      ],
    },
    {
      section: 'FINANCE',
      items: [
        { label: 'Expense ledger', path: '/startup/ledger', icon: BookOpen },
        { label: 'Budget vs actuals', path: '/startup/budgets', icon: Banknote },
        { label: 'Reports', path: '/startup/reports', icon: FileText },
      ],
    },
    {
      section: 'WORKSPACE',
      items: [
        { label: 'Team & roles', path: '/startup/team', icon: Users },
        { label: 'Notifications', path: '/startup/notifications', badge: notifBadge, icon: Bell },
      ],
    },
  ];

  const institutionNav: NavGroup[] = [
    {
      section: '',
      items: [{ label: 'Dashboard', path: '/institution/dashboard', icon: LayoutDashboard }],
    },
    {
      section: 'PROGRAMS',
      items: [
        { label: 'Grant programs', path: '/institution/programs', icon: FolderKanban },
        { label: 'Portfolio', path: '/institution/startups', icon: Briefcase },
      ],
    },
    {
      section: 'REVIEWS',
      items: [
        { label: 'Review queue', path: '/institution/reviews', badge: '6', icon: CheckSquare },
        { label: 'Approvals', path: '/institution/approvals', icon: Award },
        { label: 'Reconciliation', path: '/institution/reconciliation', badge: '1', icon: Banknote },
      ],
    },
    {
      section: 'WORKSPACE',
      items: [
        { label: 'Team & roles', path: '/institution/team', icon: Users },
        { label: 'Notifications', path: '/institution/notifications', badge: notifBadge, icon: Bell },
        { label: 'Reports & audit', path: '/institution/reports', icon: FileText },
      ],
    },
  ];

  const currentNav = isInstitution ? institutionNav : startupNav;

  const handleLogout = () => {
    localStorage.removeItem('grantstack_user');
    navigate('/auth/login');
  };

  return (
    <aside className="w-64 border-r border-[#DDD8CC] bg-[#F1EEE7] text-[#3E4A63] flex flex-col h-screen fixed left-0 top-0 z-30 select-none">
      {/* Brand Header */}
      <div className="h-14 flex items-center px-4 border-b border-[#DDD8CC]">
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded bg-[#16213A] text-white flex items-center justify-center font-bold text-xs">
            G
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight text-[#16213A] block leading-none">
              Grant Ledger
            </span>
            <span className="text-[10px] text-[#5A6275]">
              {isInstitution ? 'Institution workspace' : 'Startup workspace'}
            </span>
          </div>
        </div>
      </div>

      {/* Org pill */}
      <div className="px-3 py-2.5 border-b border-[#DDD8CC]">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-white border border-[#DDD8CC]">
          <div className="w-7 h-7 rounded bg-[#E5EEF9] text-[#1E4E8C] flex items-center justify-center font-semibold text-[11px] shrink-0">
            {isInstitution ? 'RI' : 'TA'}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-[#16213A] truncate">{currentUser.organizationName}</div>
            <div className="text-[10px] text-[#5A6275] truncate">{currentUser.email}</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {currentNav.map((group, gIdx) => (
          <div key={gIdx} className="space-y-0.5">
            {group.section && (
              <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#5A6275]">
                {group.section}
              </div>
            )}
            {group.items.map((item, iIdx) => (
              <NavLink
                key={iIdx}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition ${
                    isActive
                      ? 'bg-white text-[#16213A] shadow-sm font-semibold border-l-2 border-[#0E6466]'
                      : 'text-[#3E4A63] hover:text-[#16213A] hover:bg-white/60'
                  }`
                }
              >
                <span className="flex items-center gap-2">
                  <item.icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="text-[10px] font-mono px-1.5 rounded-full font-bold bg-[#ECEAE4] text-[#4A5266]">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-[#DDD8CC] bg-[#EAE6DE] flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#16213A] text-white flex items-center justify-center text-xs font-semibold shrink-0">
            {currentUser.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#16213A] truncate">{currentUser.name}</p>
            <p className="text-[10px] text-[#5A6275] truncate">
              {currentUser.role === 'STARTUP_FOUNDER' ? 'Founder' : 'Institution Officer'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign out"
          className="p-1 text-[#5A6275] hover:text-[#16213A] rounded transition"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
