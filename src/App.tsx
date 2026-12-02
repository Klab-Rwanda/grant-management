import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { DataUnavailablePage } from './components/common/DataUnavailablePage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { OnboardingWizard } from './pages/auth/OnboardingWizard';
import { TeamRolesPage } from './pages/startup/TeamRolesPage';
import { StartupApiPage } from './pages/startup/StartupApiPage';
import { InstitutionApiPage } from './pages/institution/InstitutionApiPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public homepage */}
          <Route path="/" element={<LandingPage />} />

          {/* Auth Routes */}
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/forgot" element={<DataUnavailablePage title="Password reset" />} />
          <Route path="/auth/onboarding" element={<OnboardingWizard />} />

          {/* Routes backed by startup APIs. Unsupported legacy features retain explicit empty states. */}
          <Route path="/startup" element={<AppLayout title="Dashboard" breadcrumbs={['Dashboard']} />}>
            <Route index element={<Navigate to="/startup/dashboard" replace />} />
            <Route path="dashboard" element={<StartupApiPage section="dashboard" />} />
            <Route path="chart-of-accounts" element={<StartupApiPage section="chart-of-accounts" />} />
            <Route path="journal" element={<StartupApiPage section="journal" />} />
            <Route path="accounting-ledger" element={<StartupApiPage section="accounting-ledger" />} />
            <Route path="ledger" element={<StartupApiPage section="ledger" />} />
            <Route path="expenses" element={<StartupApiPage section="expenses" />} />
            <Route path="tasks" element={<StartupApiPage section="team" />} />
            <Route path="budgets" element={<DataUnavailablePage title="Budget vs actuals" />} />
            <Route path="burn-runway" element={<DataUnavailablePage title="Burn and runway" />} />
            <Route path="activity-log" element={<StartupApiPage section="activity-log" />} />
            <Route path="grants" element={<StartupApiPage section="grants" />} />
            <Route path="grants/:id" element={<StartupApiPage section="grants" />} />
            <Route path="grant-offer" element={<StartupApiPage section="grant-offer" />} />
            <Route path="tranches" element={<StartupApiPage section="tranches" />} />
            <Route path="evidence" element={<StartupApiPage section="evidence" />} />
            <Route path="milestones" element={<StartupApiPage section="milestones" />} />
            <Route path="submissions" element={<StartupApiPage section="submissions" />} />
            <Route path="reports" element={<DataUnavailablePage title="Reports" />} />
            <Route path="notifications" element={<DataUnavailablePage title="Notifications" />} />
            <Route path="bank-import" element={<DataUnavailablePage title="Bank import" />} />
            <Route path="team" element={<TeamRolesPage />} />
            <Route path="integrations" element={<DataUnavailablePage title="Integrations" />} />
          </Route>

          {/* Routes backed by institution workflow APIs. */}
          <Route path="/institution" element={<AppLayout title="Institution Workspace" breadcrumbs={['Programs']} />}>
            <Route index element={<Navigate to="/institution/dashboard" replace />} />
            <Route path="dashboard" element={<InstitutionApiPage section="dashboard" />} />
            <Route path="programs" element={<InstitutionApiPage section="programs" />} />
            <Route path="programs/new" element={<InstitutionApiPage section="programs/new" />} />
            <Route path="programs/setup-grant" element={<InstitutionApiPage section="programs/setup-grant" />} />
            <Route path="programs/:id" element={<InstitutionApiPage section="programs" />} />
            <Route path="startups" element={<InstitutionApiPage section="startups" />} />
            <Route path="reviews" element={<InstitutionApiPage section="reviews" />} />
            <Route path="reviews/detail" element={<InstitutionApiPage section="reviews/detail" />} />
            <Route path="reviews/:id" element={<InstitutionApiPage section="reviews/detail" />} />
            <Route path="approvals" element={<InstitutionApiPage section="approvals" />} />
            <Route path="reconciliation" element={<InstitutionApiPage section="reconciliation" />} />
            <Route path="sla-rules" element={<DataUnavailablePage title="SLA rules" />} />
            <Route path="team" element={<InstitutionApiPage section="team" />} />
            <Route path="notifications" element={<DataUnavailablePage title="Notifications" />} />
            <Route path="reports" element={<DataUnavailablePage title="Reports" />} />
          </Route>

          <Route path="/admin" element={<AppLayout title="Platform Governance" breadcrumbs={['Platform governance']} platformAdminOnly />}>
            <Route index element={<Navigate to="/admin/tenants" replace />} />
            <Route path="dashboard" element={<Navigate to="/admin/tenants" replace />} />
            <Route path="tenants" element={<AdminDashboard activeTab="tenants" />} />
            <Route path="health" element={<AdminDashboard activeTab="health" />} />
            <Route path="audit" element={<AdminDashboard activeTab="audit" />} />
            <Route path="schema" element={<AdminDashboard activeTab="schema" />} />
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
