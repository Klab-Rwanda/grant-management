import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { AdminLayout } from './components/layout/AdminLayout';

// Lazy-loaded pages — each becomes its own chunk
const LandingPage = lazy(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));

const LoginPage = lazy(() => import('./pages/auth/AuthPages').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/AuthPages').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/auth/AuthPages').then(m => ({ default: m.ForgotPasswordPage })));
const OnboardingWizard = lazy(() => import('./pages/auth/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));

const StartupDashboard = lazy(() => import('./pages/startup/StartupDashboard').then(m => ({ default: m.StartupDashboard })));
const GeneralLedgerPage = lazy(() => import('./pages/startup/GeneralLedgerPage').then(m => ({ default: m.GeneralLedgerPage })));
const BudgetManagement = lazy(() => import('./pages/startup/BudgetManagement').then(m => ({ default: m.BudgetManagement })));
const GrantsOverview = lazy(() => import('./pages/startup/GrantsOverview').then(m => ({ default: m.GrantsOverview })));
const GrantDetailPage = lazy(() => import('./pages/startup/GrantsOverview').then(m => ({ default: m.GrantDetailPage })));
const TrancheManagement = lazy(() => import('./pages/startup/TrancheManagement').then(m => ({ default: m.TrancheManagement })));
const EvidenceVault = lazy(() => import('./pages/startup/EvidenceVault').then(m => ({ default: m.EvidenceVault })));
const Milestones = lazy(() => import('./pages/startup/Milestones').then(m => ({ default: m.Milestones })));
const SubmissionCenter = lazy(() => import('./pages/startup/SubmissionCenter').then(m => ({ default: m.SubmissionCenter })));
const FinancialReports = lazy(() => import('./pages/startup/ReportsAndNotifications').then(m => ({ default: m.FinancialReports })));
const NotificationsPage = lazy(() => import('./pages/startup/ReportsAndNotifications').then(m => ({ default: m.NotificationsPage })));
const TeamRolesPage = lazy(() => import('./pages/startup/TeamRolesPage').then(m => ({ default: m.TeamRolesPage })));
const GrantOfferAcceptancePage = lazy(() => import('./pages/startup/GrantOfferAcceptancePage').then(m => ({ default: m.GrantOfferAcceptancePage })));

const InstitutionDashboard = lazy(() => import('./pages/institution/InstitutionDashboard').then(m => ({ default: m.InstitutionDashboard })));
const GrantPrograms = lazy(() => import('./pages/institution/ProgramsAndPortfolio').then(m => ({ default: m.GrantPrograms })));
const ProgramDetail = lazy(() => import('./pages/institution/ProgramsAndPortfolio').then(m => ({ default: m.ProgramDetail })));
const StartupPortfolio = lazy(() => import('./pages/institution/ProgramsAndPortfolio').then(m => ({ default: m.StartupPortfolio })));
const FinancialReviewCenter = lazy(() => import('./pages/institution/ReviewAndApproval').then(m => ({ default: m.FinancialReviewCenter })));
const ApprovalManagement = lazy(() => import('./pages/institution/ReviewAndApproval').then(m => ({ default: m.ApprovalManagement })));
const DisbursementReconciliation = lazy(() => import('./pages/institution/DisbursementReconciliation').then(m => ({ default: m.DisbursementReconciliation })));
const CreateGrantProgram = lazy(() => import('./pages/institution/GrantSetupWizard').then(m => ({ default: m.CreateGrantProgram })));
const GrantSetupWizard = lazy(() => import('./pages/institution/GrantSetupWizard').then(m => ({ default: m.GrantSetupWizard })));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));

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
        <Suspense fallback={<div className="min-h-screen bg-[#F7F5F0]" />}>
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
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
