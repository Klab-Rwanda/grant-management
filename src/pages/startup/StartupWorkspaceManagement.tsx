import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Copy, Mail, UserPlus, Users } from 'lucide-react';
import {
  createStartupInvitation,
  StartupApiError,
} from '../../api/startups';
import type { StartupInvitation, StartupInviteRole } from '../../api/startups';
import { useApp } from '../../context/AppContext';

export const StartupWorkspaceManagement: React.FC = () => {
  const { accessToken, currentUser } = useApp();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StartupInviteRole>('finance_lead');
  const [invitation, setInvitation] = useState<StartupInvitation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accessToken || !currentUser.organizationId) return;

    setError(null);
    setNotice(null);
    setInvitation(null);
    setIsSubmitting(true);

    try {
      const created = await createStartupInvitation(
        accessToken,
        currentUser.organizationId,
        { email: email.trim(), role }
      );
      setInvitation(created);
      setEmail('');
      setNotice(
        created.emailDelivery?.status === 'sent'
          ? `Invitation email sent to ${created.email}.`
          : `Invitation created for ${created.email}. Automatic email delivery was not successful.`
      );
    } catch (requestError) {
      setError(
        requestError instanceof StartupApiError
          ? requestError.message
          : 'Unable to create the invitation. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!invitation?.inviteToken) return;

    const link = new URL('/auth/register', window.location.origin);
    link.searchParams.set('inviteToken', invitation.inviteToken);
    link.searchParams.set('email', invitation.email);

    try {
      await navigator.clipboard.writeText(link.toString());
      setNotice('Invitation link copied.');
    } catch {
      setError('Could not copy the invitation link. Please copy it from the address field manually.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-serif font-normal tracking-tight text-[#16213A]">
          Team &amp; roles
        </h1>
        <p className="mt-1 text-xs text-[#5A6275]">
          Manage workspace access and invite startup team members.
        </p>
      </header>

      {!accessToken ? (
        <section className="rounded-xl border border-[#DDD8CC] bg-white p-6 text-sm text-[#5A6275]">
          Sign in to manage a startup workspace.{' '}
          <Link to="/auth/login" className="font-semibold text-[#0E6466] hover:underline">
            Sign in
          </Link>
        </section>
      ) : !currentUser.organizationId ? (
        <section className="rounded-xl border border-[#DDD8CC] bg-white p-6">
          <Building2 className="mb-3 h-6 w-6 text-[#0E6466]" />
          <h2 className="text-lg font-medium text-[#16213A]">Workspace not available</h2>
          <p className="mt-1 text-xs text-[#5A6275]">
            Your startup workspace is normally created automatically from your registration details. Sign in again to retry workspace setup.
          </p>
          <Link
            to="/auth/login"
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#DDD8CC] bg-white px-4 py-2 text-xs font-medium text-[#0E6466] hover:border-[#0E6466]"
          >
            Sign in
          </Link>
        </section>
      ) : (
        <>
          <section className="rounded-xl border border-[#DDD8CC] bg-white p-6">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0E6466]" />
              <div>
                <h2 className="font-medium text-[#16213A]">{currentUser.organizationName}</h2>
                <p className="mt-1 text-[11px] text-[#5A6275]">
                  Workspace ID: <span className="font-mono">{currentUser.organizationId}</span>
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#DDD8CC] bg-white p-6">
            <div className="mb-5 flex items-center gap-2">
              <Users className="h-5 w-5 text-[#0E6466]" />
              <div>
                <h2 className="font-medium text-[#16213A]">Invite a team member</h2>
                <p className="mt-1 text-[11px] text-[#5A6275]">
                  Invitations are valid for seven days. Only workspace founders can create them.
                </p>
              </div>
            </div>

            {error && (
              <div role="alert" className="mb-4 rounded-lg border border-[#F7C6C2] bg-[#FBE6E4] p-3 text-xs text-[#9B1C1C]">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-[#C8E4D1] bg-[#E4F1E8] p-3 text-xs text-[#1D5E3A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {notice}
              </div>
            )}

            <form onSubmit={handleInvite} className="grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
              <div>
                <label htmlFor="startup-invite-email" className="mb-1 block text-xs font-medium text-[#16213A]">
                  Email address
                </label>
                <input
                  id="startup-invite-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@organization.com"
                  className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-xs text-[#16213A] focus:border-[#0E6466] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="startup-invite-role" className="mb-1 block text-xs font-medium text-[#16213A]">
                  Workspace role
                </label>
                <select
                  id="startup-invite-role"
                  value={role}
                  onChange={(event) => {
                    if (event.target.value === 'finance_lead' || event.target.value === 'operations_lead') {
                      setRole(event.target.value);
                    }
                  }}
                  className="w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs text-[#16213A] focus:border-[#0E6466] focus:outline-none"
                >
                  <option value="finance_lead">Finance lead</option>
                  <option value="operations_lead">Operations lead</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0E6466] px-4 py-2 text-xs font-medium text-white hover:bg-[#0B4F51] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {isSubmitting ? 'Creating...' : 'Create invitation'}
              </button>
            </form>

            {invitation && (
              <div className="mt-5 rounded-lg border border-[#DDD8CC] bg-[#FAF8F5] p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="text-xs text-[#16213A]">
                    <p className="font-medium">Invitation created for {invitation.email}</p>
                    <p className="mt-1 text-[11px] text-[#5A6275]">
                      Role: {invitation.role === 'finance_lead' ? 'Finance lead' : 'Operations lead'} · Expires{' '}
                      {new Date(invitation.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  {invitation.inviteToken && (
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs font-medium text-[#16213A] hover:bg-[#F1EEE7]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy invite link
                    </button>
                  )}
                </div>
                {!invitation.inviteToken && (
                  <p className="mt-3 flex items-start gap-2 text-[11px] text-[#7A4A00]">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    The backend created the invitation but did not return an invitation token or send an email in this environment.
                  </p>
                )}
              </div>
            )}

            <p className="mt-5 border-t border-[#EEEAE2] pt-4 text-[11px] text-[#5A6275]">
              The current backend supports creating and accepting invitations. Member listing, invitation history, revocation, and resend endpoints are not available yet.
            </p>
          </section>
        </>
      )}
    </div>
  );
};
