import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Shield,
  Mail,
  Check,
  Clock,
  Trash2,
  Lock,
  Send,
  RefreshCw,
  CheckCircle2,
  Search,
  Copy,
  PauseCircle,
  PlayCircle,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Modal } from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { STAFF_ROLE_META } from '../../data/mockData';
import { StaffRole, StaffWorkspace, TeamMember } from '../../types';

export const TeamRolesPage: React.FC = () => {
  const {
    currentUser,
    teamMembers,
    inviteTeamMember,
    resendTeamInvite,
    acceptTeamInvite,
    updateTeamMemberRole,
    toggleTeamMemberStatus,
    removeTeamMember,
    sendEmail,
  } = useApp();

  const isInstitution = currentUser.role === 'INSTITUTION_OFFICER';
  const defaultWorkspace: StaffWorkspace = isInstitution ? 'INSTITUTION' : 'STARTUP';

  const [workspaceFilter, setWorkspaceFilter] = useState<'CURRENT' | 'ALL'>('CURRENT');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INVITED' | 'SUSPENDED'>('ALL');

  // Invite modal state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>(
    isInstitution ? 'REVIEWER' : 'FINANCE_LEAD'
  );
  const [inviteNote, setInviteNote] = useState('');

  // Email composer modal state
  const [emailTarget, setEmailTarget] = useState<TeamMember | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);

  // Toast notice banner
  const [notice, setNotice] = useState<{ text: string; emailId?: string } | null>(null);

  const showNotice = (text: string, emailId?: string) => {
    setNotice({ text, emailId });
    setTimeout(() => setNotice(null), 5000);
  };

  const scopedMembers = useMemo(() => {
    return teamMembers.filter((m) => {
      if (workspaceFilter === 'CURRENT' && m.workspace !== defaultWorkspace) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.roleLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [teamMembers, workspaceFilter, defaultWorkspace, statusFilter, searchQuery]);

  const workspaceBaseMembers = teamMembers.filter((m) =>
    workspaceFilter === 'ALL' ? true : m.workspace === defaultWorkspace
  );
  const activeCount = workspaceBaseMembers.filter((m) => m.status === 'ACTIVE').length;
  const invitedCount = workspaceBaseMembers.filter((m) => m.status === 'INVITED').length;

  const availableRoles: StaffRole[] =
    defaultWorkspace === 'INSTITUTION' && workspaceFilter === 'CURRENT'
      ? ['PROGRAM_MANAGER', 'REVIEWER', 'COMMITTEE_CHAIR']
      : workspaceFilter === 'ALL'
      ? ['FOUNDER', 'FINANCE_LEAD', 'OPERATIONS', 'AUDITOR', 'PROGRAM_MANAGER', 'REVIEWER', 'COMMITTEE_CHAIR']
      : ['FINANCE_LEAD', 'OPERATIONS', 'AUDITOR', 'FOUNDER'];

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const roleWorkspace = STAFF_ROLE_META[inviteRole].workspace;
    const { member, email } = inviteTeamMember({
      name: inviteName.trim() || undefined,
      email: inviteEmail.trim(),
      role: inviteRole,
      workspace: roleWorkspace,
      note: inviteNote.trim() || undefined,
    });
    setIsInviteModalOpen(false);
    setInviteName('');
    setInviteEmail('');
    setInviteNote('');
    showNotice(
      `Invitation email sent to ${member.email} (Code: ${member.inviteCode}).`,
      email.id
    );
  };

  const handleResendInvite = (member: TeamMember) => {
    const email = resendTeamInvite(member.id);
    if (email) {
      showNotice(`Reminder invitation email re-sent to ${member.email}.`, email.id);
    }
  };

  const handleCopyInviteCode = (member: TeamMember) => {
    const code = member.inviteCode || 'GRANT-2026-INV';
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${window.location.origin}/auth/register?code=${code}&email=${encodeURIComponent(member.email)}`).catch(() => {});
    }
    showNotice(`Copied invitation link for ${member.email} (Code: ${code}).`);
  };

  const handleOpenEmailModal = (member: TeamMember) => {
    setEmailTarget(member);
    setEmailSubject(`Grant Ledger · Follow-up for ${member.name}`);
    setEmailBody(`Hi ${member.name},\n\n`);
  };

  const handleSendDirectEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTarget || !emailSubject.trim() || !emailBody.trim()) return;
    const sent = sendEmail({
      to: emailTarget.email,
      toName: emailTarget.name,
      from: currentUser.email,
      subject: emailSubject.trim(),
      body: emailBody.trim(),
      category: 'SYSTEM',
    });
    const targetEmail = emailTarget.email;
    setEmailTarget(null);
    setEmailSubject('');
    setEmailBody('');
    showNotice(`Email sent to ${targetEmail}.`, sent.id);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const removed = deleteTarget;
    removeTeamMember(removed.id);
    setDeleteTarget(null);
    showNotice(`Removed ${removed.name} (${removed.email}) from workspace staff.`);
  };

  const outboxPath = isInstitution ? '/institution/notifications' : '/startup/notifications';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header matching G-08 */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
            Team & roles
          </h1>
          <p className="text-xs text-[#5A6275] mt-1">
            {isInstitution ? 'Riverbend Innovation Trust' : 'Tembo Agritech Ltd'} · Staff directory, email invitations, role permissions & audit ownership
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            to={`${outboxPath}?tab=emails`}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-white border border-[#DDD8CC] text-[#16213A] hover:bg-[#F1EEE7] shadow-ledger transition flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-[#0E6466]" />
            <span>Email Outbox</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setInviteRole(isInstitution ? 'REVIEWER' : 'FINANCE_LEAD');
              setIsInviteModalOpen(true);
            }}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#0E6466] text-white hover:bg-[#0B4F51] shadow-ledger transition flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Invite staff member</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] rounded-lg text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
          {notice.emailId && (
            <Link
              to={`${outboxPath}?tab=emails&emailId=${notice.emailId}`}
              className="text-xs font-semibold text-[#0E6466] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>View sent email</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>
      )}

      {/* Role Definitions Card */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {defaultWorkspace === 'INSTITUTION' ? (
          <>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Program Manager</span>
                <Shield className="w-4 h-4 text-[#0E6466]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Configures programs, SLA rules, escalations & wire reconciliation.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Financial Reviewer</span>
                <Shield className="w-4 h-4 text-[#0E6466]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Audits claimed lines, receipts, and submits verification reports.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Committee Chair</span>
                <Shield className="w-4 h-4 text-[#5A6275]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Authorizes final tranche release and disbursement sign-offs.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>External Auditor</span>
                <Lock className="w-4 h-4 text-[#D97706]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Read-only verification of vouchers, SHA hashes, and logs.</p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Founder & CEO</span>
                <Shield className="w-4 h-4 text-[#0E6466]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Full signatory for legal grant offers, bank accounts, and disbursements.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Finance Lead</span>
                <Shield className="w-4 h-4 text-[#0E6466]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Posts double-entry journals, balances trial balance, tags tranches.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Operations</span>
                <Shield className="w-4 h-4 text-[#5A6275]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Submits milestone deliverables, uploads field receipts, manages tasks.</p>
            </div>
            <div className="bg-white border border-[#DDD8CC] rounded-lg p-4 shadow-ledger">
              <div className="text-xs font-semibold text-[#16213A] flex items-center justify-between mb-1">
                <span>Auditor / Reviewer</span>
                <Lock className="w-4 h-4 text-[#D97706]" />
              </div>
              <p className="text-[11px] text-[#5A6275]">Strict read-only inspection of vouchers, hashes, and bank reconciliations.</p>
            </div>
          </>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#DDD8CC] rounded-lg p-3 shadow-ledger text-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#5A6275] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name, email or role..."
            className="w-full pl-8 pr-3 py-1.5 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-[#F1EEE7] border border-[#DDD8CC] rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setWorkspaceFilter('CURRENT')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                workspaceFilter === 'CURRENT' ? 'bg-[#16213A] text-white' : 'text-[#5A6275] hover:text-[#16213A]'
              }`}
            >
              This Workspace
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceFilter('ALL')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                workspaceFilter === 'ALL' ? 'bg-[#16213A] text-white' : 'text-[#5A6275] hover:text-[#16213A]'
              }`}
            >
              All Directory
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-2.5 py-1.5 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] bg-white focus:outline-none focus:border-[#0E6466]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active only</option>
            <option value="INVITED">Invite pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {/* Team Table */}
      <div className="bg-white border border-[#DDD8CC] rounded-lg shadow-ledger overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F1EEE7] border-b border-[#DDD8CC] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#16213A] uppercase tracking-wider">
            Workspace Staff ({scopedMembers.length})
          </h2>
          <span className="text-xs text-[#5A6275]">
            {activeCount} active {activeCount === 1 ? 'seat' : 'seats'} · {invitedCount} {invitedCount === 1 ? 'invitation' : 'invitations'} pending
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#DDD8CC] bg-[#FAF8F5] text-[#5A6275]">
                <th className="py-2.5 px-4 text-left font-medium">Staff Member</th>
                <th className="py-2.5 px-4 text-left font-medium">Workspace Role</th>
                <th className="py-2.5 px-4 text-left font-medium">Permissions Scope</th>
                <th className="py-2.5 px-4 text-left font-medium">Status</th>
                <th className="py-2.5 px-4 text-left font-medium">Joined / Invited</th>
                <th className="py-2.5 px-4 text-right font-medium pr-4">Email & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8CC]/60 font-sans">
              {scopedMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#5A6275]">
                    No staff members match your current filter.
                  </td>
                </tr>
              ) : (
                scopedMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#16213A] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {m.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </div>
                        <div>
                          <div className="font-medium text-[#16213A] flex items-center gap-1.5">
                            <span>{m.name}</span>
                            {workspaceFilter === 'ALL' && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 bg-[#F1EEE7] border border-[#DDD8CC] rounded text-[#5A6275]">
                                {m.workspace}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#5A6275] font-mono">{m.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={m.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as StaffRole;
                          updateTeamMemberRole(m.id, nextRole);
                          showNotice(`Updated ${m.name}'s role to ${STAFF_ROLE_META[nextRole].label}.`);
                        }}
                        aria-label={`Change role for ${m.name}`}
                        className="px-2 py-1 rounded bg-[#F1EEE7] border border-[#DDD8CC] text-[#16213A] text-[11px] font-medium focus:outline-none focus:border-[#0E6466] cursor-pointer"
                      >
                        {(Object.keys(STAFF_ROLE_META) as StaffRole[]).map((roleKey) => (
                          <option key={roleKey} value={roleKey}>
                            {STAFF_ROLE_META[roleKey].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-[#5A6275] max-w-xs truncate text-[11px]" title={m.permissions}>
                      {m.permissions}
                    </td>
                    <td className="py-3 px-4">
                      {m.status === 'ACTIVE' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#0E6466] font-medium">
                          <Check className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                      {m.status === 'INVITED' && (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#D97706] font-medium">
                            <Clock className="w-3.5 h-3.5" /> Pending invite
                          </span>
                          {m.inviteCode && (
                            <div className="text-[10px] font-mono text-[#5A6275]">{m.inviteCode}</div>
                          )}
                        </div>
                      )}
                      {m.status === 'SUSPENDED' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#9B1C1C] font-medium">
                          <PauseCircle className="w-3.5 h-3.5" /> Suspended
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#5A6275] text-[11px]">
                      <div>{m.joined}</div>
                      {m.lastEmailedAt && (
                        <div className="text-[10px] font-mono text-[#8C8573]">Emailed {m.lastEmailedAt}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {m.status === 'INVITED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleResendInvite(m)}
                              title="Resend invitation email"
                              className="px-2 py-1 rounded border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#16213A] text-[11px] font-medium inline-flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3 text-[#0E6466]" />
                              <span>Resend</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyInviteCode(m)}
                              title="Copy invite link & code"
                              className="p-1.5 rounded border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#5A6275] hover:text-[#16213A]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                acceptTeamInvite(m.id);
                                showNotice(`Activated ${m.name} (${m.email}) and sent welcome email.`);
                              }}
                              title="Simulate invite acceptance"
                              className="px-2 py-1 rounded bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] hover:bg-[#d4eadb] text-[11px] font-medium"
                            >
                              Activate
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenEmailModal(m)}
                          title={`Send email to ${m.email}`}
                          className="p-1.5 rounded border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#0E6466]"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>

                        {m.status !== 'INVITED' && (
                          <button
                            type="button"
                            onClick={() => {
                              toggleTeamMemberStatus(m.id);
                              showNotice(
                                m.status === 'ACTIVE'
                                  ? `Suspended access for ${m.name}.`
                                  : `Reactivated access for ${m.name}.`
                              );
                            }}
                            title={m.status === 'ACTIVE' ? 'Suspend staff access' : 'Reactivate staff access'}
                            className="p-1.5 rounded border border-[#DDD8CC] bg-white hover:bg-[#F1EEE7] text-[#5A6275] hover:text-[#16213A]"
                          >
                            {m.status === 'ACTIVE' ? (
                              <PauseCircle className="w-3.5 h-3.5" />
                            ) : (
                              <PlayCircle className="w-3.5 h-3.5 text-[#0E6466]" />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          title={`Remove ${m.name}`}
                          className="p-1.5 rounded border border-[#DDD8CC] bg-white hover:bg-[#FDF2F2] text-[#5A6275] hover:text-[#C0392B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Staff Member Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite staff member"
        description="Generates an invitation code and dispatches an onboarding email."
      >
        <form onSubmit={handleInvite} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Full Name (optional)</label>
            <input
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Miriam Wanjiku"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Work Email Address *</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="e.g. miriam@tembo-agritech.example"
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Role & Permissions</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as StaffRole)}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            >
              {availableRoles.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {STAFF_ROLE_META[roleKey].label} — {STAFF_ROLE_META[roleKey].permissions}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Personal Welcome Note (optional)</label>
            <textarea
              rows={2}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="Include onboarding context or tranche instructions..."
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-xs text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsInviteModalOpen(false)}
              className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#0E6466] text-white rounded-md hover:bg-[#0B4F51] inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Invitation Email</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Compose Direct Staff Email Modal */}
      <Modal
        isOpen={Boolean(emailTarget)}
        onClose={() => setEmailTarget(null)}
        title={emailTarget ? `Email ${emailTarget.name}` : 'Email Staff Member'}
        description={emailTarget ? `Send direct message to ${emailTarget.email}` : undefined}
      >
        <form onSubmit={handleSendDirectEmail} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Recipient</label>
            <input
              type="text"
              readOnly
              value={emailTarget ? `${emailTarget.name} <${emailTarget.email}>` : ''}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md bg-[#FAF9F5] text-[#5A6275] font-mono"
            />
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Subject *</label>
            <input
              type="text"
              required
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#16213A] mb-1">Message *</label>
            <textarea
              rows={5}
              required
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              placeholder="Write your message..."
              className="w-full px-3 py-2 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEmailTarget(null)}
              className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#0E6466] text-white rounded-md hover:bg-[#0B4F51] inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Email</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Remove Staff Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove staff member"
        description="Revokes workspace access while preserving historical audit log attribution."
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-[#5A6275] leading-relaxed">
              Are you sure you want to remove <strong className="text-[#16213A]">{deleteTarget.name}</strong> ({deleteTarget.email})? Existing journal entries and audit signatures remain intact.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 bg-[#C0392B] text-white rounded-md hover:bg-[#A52E22]"
              >
                Confirm Removal
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
