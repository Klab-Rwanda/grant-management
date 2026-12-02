import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { DataUnavailablePage } from './components/common/DataUnavailablePage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { OnboardingWizard } from './pages/auth/OnboardingWizard';
import { TeamRolesPage } from './pages/startup/TeamRolesPage';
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

          {/* Startup routes without backend data use explicit empty states. */}
          <Route path="/startup" element={<AppLayout title="Dashboard" breadcrumbs={['Dashboard']} />}>
            <Route index element={<Navigate to="/startup/dashboard" replace />} />
            <Route path="dashboard" element={<DataUnavailablePage title="Startup dashboard" />} />
            <Route path="chart-of-accounts" element={<DataUnavailablePage title="Chart of accounts" />} />
            <Route path="journal" element={<DataUnavailablePage title="Journal entries" />} />
            <Route path="accounting-ledger" element={<DataUnavailablePage title="Accounting ledger" />} />
            <Route path="ledger" element={<DataUnavailablePage title="General ledger" />} />
            <Route path="budgets" element={<DataUnavailablePage title="Budget vs actuals" />} />
            <Route path="burn-runway" element={<DataUnavailablePage title="Burn and runway" />} />
            <Route path="activity-log" element={<DataUnavailablePage title="Activity log" />} />
            <Route path="grants" element={<DataUnavailablePage title="Grants" />} />
            <Route path="grants/:id" element={<DataUnavailablePage title="Grant details" />} />
            <Route path="grant-offer" element={<DataUnavailablePage title="Grant offer" />} />
            <Route path="tranches" element={<DataUnavailablePage title="Tranches" />} />
            <Route path="evidence" element={<DataUnavailablePage title="Evidence vault" />} />
            <Route path="milestones" element={<DataUnavailablePage title="Milestones" />} />
            <Route path="submissions" element={<DataUnavailablePage title="Submissions" />} />
            <Route path="reports" element={<DataUnavailablePage title="Reports" />} />
            <Route path="notifications" element={<DataUnavailablePage title="Notifications" />} />
            <Route path="bank-import" element={<DataUnavailablePage title="Bank import" />} />
            <Route path="team" element={<TeamRolesPage />} />
            <Route path="integrations" element={<DataUnavailablePage title="Integrations" />} />
          </Route>

          {/* Institution APIs are not available yet. */}
          <Route path="/institution" element={<AppLayout title="Institution Workspace" breadcrumbs={['Programs']} />}>
            <Route index element={<DataUnavailablePage title="Institution workspace" />} />
            <Route path="dashboard" element={<DataUnavailablePage title="Institution dashboard" />} />
            <Route path="programs" element={<DataUnavailablePage title="Grant programs" />} />
            <Route path="programs/new" element={<DataUnavailablePage title="Create grant program" />} />
            <Route path="programs/setup-grant" element={<DataUnavailablePage title="Grant setup" />} />
            <Route path="programs/:id" element={<DataUnavailablePage title="Program details" />} />
            <Route path="startups" element={<DataUnavailablePage title="Startup portfolio" />} />
            <Route path="reviews" element={<DataUnavailablePage title="Review queue" />} />
            <Route path="reviews/detail" element={<DataUnavailablePage title="Review details" />} />
            <Route path="reviews/:id" element={<DataUnavailablePage title="Review details" />} />
            <Route path="approvals" element={<DataUnavailablePage title="Approvals" />} />
            <Route path="reconciliation" element={<DataUnavailablePage title="Disbursement reconciliation" />} />
            <Route path="sla-rules" element={<DataUnavailablePage title="SLA rules" />} />
            <Route path="team" element={<DataUnavailablePage title="Institution team" />} />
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
