import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useApp } from '../../context/AppContext';

interface AppLayoutProps {
  title?: string;
  breadcrumbs?: string[];
  platformAdminOnly?: boolean;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ title, breadcrumbs, platformAdminOnly = false }) => {
  const { isAuthenticated, currentUser, workspaceError } = useApp();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }
  if (platformAdminOnly && currentUser.role !== 'PLATFORM_ADMIN') {
    return <Navigate to="/startup/team" replace />;
  }
  if (
    currentUser.workspaceType === 'INSTITUTION' &&
    location.pathname.startsWith('/startup')
  ) {
    return <Navigate to="/institution/dashboard" replace />;
  }
  if (
    currentUser.role === 'STARTUP_FOUNDER' &&
    !currentUser.organizationId &&
    location.pathname.startsWith('/startup')
  ) {
    return <Navigate to="/auth/login" replace />;
  }
  if (
    currentUser.workspaceType === 'STARTUP' &&
    location.pathname.startsWith('/institution')
  ) {
    return <Navigate to="/startup/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      <Sidebar />
      <div className="pl-64 flex flex-col flex-1 min-w-0">
        <Header title={title} breadcrumbs={breadcrumbs} />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {workspaceError && (
            <div role="alert" className="mb-5 rounded-lg border border-[#F7C6C2] bg-[#FBE6E4] p-3 text-xs text-[#9B1C1C]">
              {workspaceError}
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
};
