import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { LandingPage } from './pages/LandingPage';

// Auth pages
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/auth/AuthPages';
import { OnboardingWizard } from './pages/auth/OnboardingWizard';

// Startup pages
import { StartupDashboard } from './pages/startup/StartupDashboard';
import { GeneralLedgerPage } from './pages/startup/GeneralLedgerPage';
import { BudgetManagement } from './pages/startup/BudgetManagement';
import { GrantsOverview, GrantDetailPage } from './pages/startup/GrantsOverview';
import { TrancheManagement } from './pages/startup/TrancheManagement';
import { EvidenceVault } from './pages/startup/EvidenceVault';
import { Milestones } from './pages/startup/Milestones';
import { SubmissionCenter } from './pages/startup/SubmissionCenter';
import { FinancialReports, NotificationsPage } from './pages/startup/ReportsAndNotifications';
import { TeamRolesPage } from './pages/startup/TeamRolesPage';
import { GrantOfferAcceptancePage } from './pages/startup/GrantOfferAcceptancePage';

// Institution pages
import { InstitutionDashboard } from './pages/institution/InstitutionDashboard';
import { GrantPrograms, ProgramDetail, StartupPortfolio } from './pages/institution/ProgramsAndPortfolio';
import { FinancialReviewCenter, ApprovalManagement } from './pages/institution/ReviewAndApproval';
import { DisbursementReconciliation } from './pages/institution/DisbursementReconciliation';
import { CreateGrantProgram, GrantSetupWizard } from './pages/institution/GrantSetupWizard';

// Admin pages
import { AdminDashboard } from './pages/admin/AdminDashboard';

// Auth guard: redirects to login if no user session
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useApp();
  const saved = localStorage.getItem('grantstack_user');
  if (!saved && !currentUser) return <Navigate to="/auth/login" replace />;
  return <>{children}</>;
};

// Role guard: redirects if wrong role tries to access a workspace
const RequireRole: React.FC<{ allowed: string[]; children: React.ReactNode }> = ({ allowed, children }) => {
  const { currentUser } = useApp();
  if (!allowed.includes(currentUser.role)) {
    if (currentUser.role === 'PLATFORM_ADMIN') return <Navigate to="/admin/tenants" replace />;
    if (currentUser.role === 'INSTITUTION_OFFICER') return <Navigate to="/institution/dashboard" replace />;
    return <Navigate to="/startup/dashboard" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/forgot" element={<ForgotPasswordPage />} />
          <Route path="/auth/onboarding" element={<OnboardingWizard />} />

          {/* Startup Workspace */}
          <Route
            path="/startup"
            element={
              <RequireAuth>
                <RequireRole allowed={['STARTUP_FOUNDER']}>
                  <AppLayout title="Dashboard" breadcrumbs={['Dashboard']} />
                </RequireRole>
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StartupDashboard />} />
            <Route path="grants" element={<GrantsOverview />} />
            <Route path="grants/:id" element={<GrantDetailPage />} />
            <Route path="grant-offer" element={<GrantOfferAcceptancePage />} />
            <Route path="milestones" element={<Milestones />} />
            <Route path="evidence" element={<EvidenceVault />} />
            <Route path="tranches" element={<TrancheManagement />} />
            <Route path="submissions" element={<SubmissionCenter />} />
            <Route path="ledger" element={<GeneralLedgerPage />} />
            <Route path="budgets" element={<BudgetManagement />} />
            <Route path="reports" element={<FinancialReports />} />
            <Route path="team" element={<TeamRolesPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>

          {/* Institution Workspace */}
          <Route
            path="/institution"
            element={
              <RequireAuth>
                <RequireRole allowed={['INSTITUTION_OFFICER']}>
                  <AppLayout title="Institution Workspace" breadcrumbs={['Programs']} />
                </RequireRole>
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<InstitutionDashboard />} />
            <Route path="programs" element={<GrantPrograms />} />
            <Route path="programs/new" element={<CreateGrantProgram />} />
            <Route path="programs/setup-grant" element={<GrantSetupWizard />} />
            <Route path="programs/:id" element={<ProgramDetail />} />
            <Route path="startups" element={<StartupPortfolio />} />
            <Route path="reviews" element={<FinancialReviewCenter />} />
            <Route path="reviews/:id" element={<ApprovalManagement />} />
            <Route path="approvals" element={<ApprovalManagement />} />
            <Route path="reconciliation" element={<DisbursementReconciliation />} />
            <Route path="team" element={<TeamRolesPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="reports" element={<FinancialReports />} />
          </Route>

          {/* Admin Workspace — visually and structurally separate */}
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <RequireRole allowed={['PLATFORM_ADMIN']}>
                  <AdminLayout />
                </RequireRole>
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="tenants" replace />} />
            <Route path="tenants" element={<AdminDashboard activeTab="tenants" />} />
            <Route path="health" element={<AdminDashboard activeTab="health" />} />
            <Route path="audit" element={<AdminDashboard activeTab="audit" />} />
            <Route path="schema" element={<AdminDashboard activeTab="schema" />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
