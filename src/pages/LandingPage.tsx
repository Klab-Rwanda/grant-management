import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, MailCheck, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LandingPage: React.FC = () => {
  const { isAuthenticated, currentUser } = useApp();
  const authenticatedDestination = currentUser.role === 'PLATFORM_ADMIN'
    ? '/admin/tenants'
    : !currentUser.organizationId
      ? '/auth/login'
    : currentUser.workspaceType === 'INSTITUTION'
      ? '/institution/dashboard'
      : '/startup/dashboard';

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-[#16213A]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Grant Ledger home">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#16213A] font-serif text-white">
            G
          </span>
          <span className="font-semibold tracking-tight">Grant Ledger</span>
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          {isAuthenticated ? (
            <Link
              to={authenticatedDestination}
              className="rounded-md bg-[#0E6466] px-4 py-2 font-medium text-white hover:bg-[#0B4F51]"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link to="/auth/login" className="font-medium text-[#0E6466] hover:underline">
                Sign in
              </Link>
              <Link
                to="/auth/register"
                className="rounded-md bg-[#0E6466] px-4 py-2 font-medium text-white hover:bg-[#0B4F51]"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#0E6466]">
            Grant workspace access
          </p>
          <h1 className="mt-4 max-w-2xl font-serif text-5xl leading-tight sm:text-6xl">
            A clear place to start managing your grant workspace.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#5A6275]">
            Create an account and your startup workspace is set up automatically from your name. Invitation links let teammates join an existing workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <Link
                to={authenticatedDestination}
                className="rounded-md bg-[#0E6466] px-5 py-3 text-sm font-medium text-white hover:bg-[#0B4F51]"
              >
                Manage startup workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/auth/register"
                  className="rounded-md bg-[#0E6466] px-5 py-3 text-sm font-medium text-white hover:bg-[#0B4F51]"
                >
                  Create account
                </Link>
                <Link
                  to="/auth/login"
                  className="rounded-md border border-[#DDD8CC] bg-white px-5 py-3 text-sm font-medium hover:border-[#0E6466]"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#DDD8CC] bg-white p-7 shadow-ledger">
          <h2 className="font-serif text-2xl">Available now</h2>
          <ul className="mt-6 space-y-5 text-sm text-[#5A6275]">
            <li className="flex gap-3">
              <Building2 className="h-5 w-5 shrink-0 text-[#0E6466]" />
              <span>Register with your name and your startup workspace is created automatically.</span>
            </li>
            <li className="flex gap-3">
              <MailCheck className="h-5 w-5 shrink-0 text-[#0E6466]" />
              <span>Invite teammates using the roles supported by the backend.</span>
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#0E6466]" />
              <span>Invitees accept securely after signing in with the invited email address.</span>
            </li>
          </ul>
          <p className="mt-7 border-t border-[#EEEAE2] pt-4 text-xs leading-relaxed text-[#5A6275]">
            Platform administrators can monitor service health, provision institutions, update institution status, and review platform audit events. Grant, ledger, and reporting data views remain unavailable until their APIs are connected.
          </p>
        </div>
      </section>
    </main>
  );
};
