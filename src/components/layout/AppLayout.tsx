import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useApp } from '../../context/AppContext';

interface AppLayoutProps {
  title?: string;
  breadcrumbs?: string[];
  platformAdminOnly?: boolean;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ title, breadcrumbs, platformAdminOnly = false }) => {
  const { isAuthenticated, currentUser } = useApp();

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }
  if (platformAdminOnly && currentUser.role !== 'PLATFORM_ADMIN') {
    return <Navigate to="/startup/team" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      <Sidebar />
      <div className="pl-64 flex flex-col flex-1 min-w-0">
        <Header title={title} breadcrumbs={breadcrumbs} />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
