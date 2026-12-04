import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createAwardTranche,
  createDisbursementSignoff,
  createFund,
  createGrantAward,
  createGrantProgram,
  createInstitutionInvitation,
  listAwardTranches,
  listActiveInstitutionStartups,
  listFunds,
  listGrantAwards,
  listGrantPrograms,
  listInstitutionInvitations,
  listInstitutionMembers,
  listInstitutionReviewQueue,
  reconcileDisbursement,
  revokeInstitutionInvitation,
  reviewSubmission,
  updateGrantProgramStatus,
  updateInstitutionMembership,
  WorkflowApiError,
  type GrantAwardRecord,
  type GrantProgramRecord,
  type InstitutionFund,
  type InstitutionInvitationRecord,
  type InstitutionMembership,
  type InstitutionStartup,
  type TrancheRecord,
  type TrancheSubmission,
} from '../../api/workflows';
import { useApp } from '../../context/AppContext';
import {
  ApiEmpty,
  ApiField,
  ApiNotice,
  ApiPage,
  ApiPanel,
  ApiRecordCard,
  ApiSelect,
  ApiSubmitButton,
} from '../../components/common/ApiWorkspaceUI';

type Props = { section: string };
const descriptions: Record<string, { title: string; description: string }> = {
  dashboard: { title: 'Institution dashboard', description: 'Live fund, program, and submission data available to this institution workspace.' },
  programs: { title: 'Grant programs', description: 'Manage institution funds and their grant programs.' },
  'programs/new': { title: 'Create grant program', description: 'Create a fund or grant program using the institution APIs.' },
  'programs/setup-grant': { title: 'Grant setup', description: 'Create awards for startups and schedule their tranches.' },
  startups: { title: 'Startup portfolio', description: 'Review grant awards linked to programs in this institution.' },
  reviews: { title: 'Review queue', description: 'Review submitted tranche packages and record a decision.' },
  'reviews/detail': { title: 'Review details', description: 'Inspect a submission and submit a review decision.' },
  approvals: { title: 'Approvals', description: 'Record a committee signoff for a tranche submission.' },
  reconciliation: { title: 'Disbursement reconciliation', description: 'Record payment details against an approved submission.' },
  team: { title: 'Institution team', description: 'Invite institution colleagues and manage active memberships.' },
};

function messageOf(error: unknown): string {
  const message =
    error instanceof WorkflowApiError || error instanceof Error
      ? error.message
      : 'The request could not be completed.';

  if (message === 'Invalid institution ID') {
    return 'Select an institution workspace before using this page.';
  }

  return message;
}
function money(amountMinor: number, currency: string): string {
  const digits = currency === 'FRW' ? 0 : 2;
  const factor = 10 ** digits;
  return `${(amountMinor / factor).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${currency}`;
}

function amountToMinorUnits(amount: string, currency: string): number {
  const digits = currency === 'FRW' ? 0 : 2;
  return Math.round(Number(amount) * 10 ** digits);
}

function amountInputStep(currency: string): string {
  return currency === 'FRW' ? '1' : '0.01';
}

function isValidInstitutionId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

export const InstitutionApiPage: React.FC<Props> = ({ section }) => {
  const { accessToken, currentUser, logout } = useApp();
  const navigate = useNavigate();
  const institutionId = currentUser.organizationId;
  const hasValidInstitutionId = isValidInstitutionId(institutionId);
  const canManage = currentUser.workspaceRole === 'grant_program_manager';
  const canReview = currentUser.workspaceRole === 'financial_reviewer';
  const canApprove = currentUser.workspaceRole === 'committee_approver';
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [funds, setFunds] = useState<InstitutionFund[]>([]);
  const [programs, setPrograms] = useState<GrantProgramRecord[]>([]);
  const [awards, setAwards] = useState<GrantAwardRecord[]>([]);
  const [tranches, setTranches] = useState<TrancheRecord[]>([]);
  const [submissions, setSubmissions] = useState<TrancheSubmission[]>([]);
  const [members, setMembers] = useState<InstitutionMembership[]>([]);
  const [invitations, setInvitations] = useState<InstitutionInvitationRecord[]>([]);
  const [programId, setProgramId] = useState('');
  const [awardId, setAwardId] = useState('');

  const handleRequestError = useCallback((requestError: unknown) => {
    if (requestError instanceof WorkflowApiError && requestError.status === 401) {
      logout();
      navigate('/auth/login', { replace: true });
      return null;
    }
    return messageOf(requestError);
  }, [logout, navigate]);

  const loadData = useCallback(async () => {
    if (!accessToken || !hasValidInstitutionId) return;
    setLoading(true);
    setError(null);
    try {
      const needsPrograms = ['dashboard', 'programs', 'programs/new', 'programs/setup-grant', 'startups'].includes(section);
      const needsFunds = ['dashboard', 'programs', 'programs/new'].includes(section);
      const requests: Array<Promise<void>> = [];
      if (needsFunds) requests.push(listFunds(accessToken, institutionId).then((result) => setFunds(result.funds)));
      if (needsPrograms) requests.push(listGrantPrograms(accessToken, institutionId).then((result) => setPrograms(result.programs)));
      if ((['reviews', 'reviews/detail'].includes(section) && (canManage || canReview)) ||
        (section === 'reconciliation' && canManage) ||
        (section === 'approvals' && (canManage || canReview)) ||
        (section === 'dashboard' && (canManage || canReview))) {
        requests.push(listInstitutionReviewQueue(accessToken, institutionId).then((result) => setSubmissions(result.submissions)));
      }
      if (section === 'team') {
        requests.push(listInstitutionMembers(accessToken, institutionId).then((result) => setMembers(result.members)));
        if (canManage) requests.push(listInstitutionInvitations(accessToken, institutionId).then((result) => setInvitations(result.invitations)));
      }
      await Promise.all(requests);
    } catch (requestError) {
      const handledMessage = handleRequestError(requestError);
      if (handledMessage) setError(handledMessage);
    } finally {
      setLoading(false);
    }
  }, [accessToken, canManage, canReview, handleRequestError, hasValidInstitutionId, institutionId, section]);

  useEffect(() => { void loadData(); }, [loadData, refreshKey]);

  useEffect(() => {
    if (!accessToken || !hasValidInstitutionId || !programId || !['startups', 'programs/setup-grant'].includes(section)) {
      setAwards([]);
      return;
    }
    let active = true;
    void listGrantAwards(accessToken, institutionId, programId)
      .then((result) => { if (active) setAwards(result.awards); })
      .catch((requestError: unknown) => {
        if (!active) return;
        const handledMessage = handleRequestError(requestError);
        if (handledMessage) setError(handledMessage);
      });
    return () => { active = false; };
  }, [accessToken, handleRequestError, hasValidInstitutionId, institutionId, programId, section, refreshKey]);

  useEffect(() => {
    if (!accessToken || !hasValidInstitutionId || !awardId || section !== 'programs/setup-grant') {
      setTranches([]);
      return;
    }
    let active = true;
    void listAwardTranches(accessToken, institutionId, awardId)
      .then((result) => { if (active) setTranches(result.tranches); })
      .catch((requestError: unknown) => {
        if (!active) return;
        const handledMessage = handleRequestError(requestError);
        if (handledMessage) setError(handledMessage);
      });
    return () => { active = false; };
  }, [accessToken, handleRequestError, hasValidInstitutionId, institutionId, awardId, section, refreshKey]);

  const perform = async (action: () => Promise<unknown>, successMessage: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      const handledMessage = handleRequestError(requestError);
      if (handledMessage) setError(handledMessage);
    } finally {
      setBusy(false);
    }
  };

  const text = descriptions[section] ?? { title: 'Institution workspace', description: 'Institution workflow data.' };
  if (!accessToken || !hasValidInstitutionId) {
    return <ApiPage title={text.title} description={text.description}><ApiEmpty>Sign in and select an institution workspace to use these API-backed features.</ApiEmpty></ApiPage>;
  }

  return (
    <ApiPage title={text.title} description={text.description}>
      {error && <ApiNotice kind="error">{error}</ApiNotice>}
      {notice && <ApiNotice>{notice}</ApiNotice>}
      {loading && <p className="text-xs text-[#5A6275]">Loading live institution data…</p>}
      {section === 'dashboard' && (
        <div className="grid gap-4 md:grid-cols-3">
          <ApiPanel title="Funds"><p className="text-2xl font-semibold text-[#16213A]">{funds.length}</p></ApiPanel>
          <ApiPanel title="Programs"><p className="text-2xl font-semibold text-[#16213A]">{programs.length}</p></ApiPanel>
          <ApiPanel title="Submissions awaiting workflow"><p className="text-2xl font-semibold text-[#16213A]">{submissions.length}</p></ApiPanel>
          <ApiPanel title="Recent programs">{programs.length ? programs.slice(0, 5).map((program) => <ProgramCard key={program._id} program={program} />) : <ApiEmpty>No grant programs have been created.</ApiEmpty>}</ApiPanel>
          <ApiPanel title="Review queue">{submissions.length ? submissions.slice(0, 5).map((submission) => <SubmissionCard key={submission._id} submission={submission} />) : <ApiEmpty>No submissions are awaiting review.</ApiEmpty>}</ApiPanel>
        </div>
      )}
      {(section === 'programs' || section === 'programs/new') && <ProgramsPanel canManage={canManage} funds={funds} programs={programs} busy={busy} onCreateFund={(input) => perform(() => createFund(accessToken, institutionId, input), 'Fund created.')} onCreateProgram={(input) => perform(() => createGrantProgram(accessToken, institutionId, input), 'Grant program created.')} onStatus={(id, status) => perform(() => updateGrantProgramStatus(accessToken, institutionId, id, status), 'Grant program status updated.')} />}
      {section === 'programs/setup-grant' && (
        <GrantSetupPanel canManage={canManage} accessToken={accessToken ?? ''} institutionId={institutionId} programs={programs} awards={awards} tranches={tranches} programId={programId} awardId={awardId} busy={busy} onProgramChange={(value) => { setProgramId(value); setAwardId(''); }} onAwardChange={setAwardId} onCreateAward={(input) => perform(() => createGrantAward(accessToken, institutionId, programId, input), 'Grant award created.')} onCreateTranche={(input) => perform(() => createAwardTranche(accessToken, institutionId, awardId, input), 'Tranche scheduled.')} />
      )}
      {section === 'startups' && (
        <div className="space-y-4">
          <ApiSelect label="Grant program" value={programId} onChange={(value) => { setProgramId(value); setAwardId(''); }} options={[{ value: '', label: 'Select a program' }, ...programs.map((program) => ({ value: program._id, label: `${program.code} · ${program.name}` }))]} />
          <ApiPanel title="Startup awards">{programId ? awards.length ? <div className="space-y-2">{awards.map((award) => <AwardCard key={award._id} award={award} />)}</div> : <ApiEmpty>No startup awards are linked to this program.</ApiEmpty> : <ApiEmpty>Select a program to view its startup portfolio.</ApiEmpty>}</ApiPanel>
        </div>
      )}
      {(section === 'reviews' || section === 'reviews/detail') && <ReviewPanel canReview={canReview} submissions={submissions} busy={busy} onReview={(submissionId, input) => perform(() => reviewSubmission(accessToken, institutionId, submissionId, input), 'Review decision recorded.')} />}
      {section === 'approvals' && <ApprovalPanel canApprove={canApprove} submissions={submissions} busy={busy} onSignoff={(submissionId, input) => perform(() => createDisbursementSignoff(accessToken, institutionId, submissionId, input), 'Committee signoff recorded.')} />}
      {section === 'reconciliation' && <ReconciliationPanel canReconcile={canManage} submissions={submissions} busy={busy} onReconcile={(submissionId, input) => perform(() => reconcileDisbursement(accessToken, institutionId, submissionId, input), 'Disbursement reconciled.')} />}
      {section === 'team' && <InstitutionTeamPanel canManage={canManage} members={members} invitations={invitations} busy={busy} onInvite={(input) => perform(() => createInstitutionInvitation(accessToken, institutionId, input), 'Institution invitation created.')} onUpdate={(membershipId, input) => perform(() => updateInstitutionMembership(accessToken, institutionId, membershipId, input), 'Membership updated.')} onRevoke={(invitationId) => perform(() => revokeInstitutionInvitation(accessToken, institutionId, invitationId), 'Invitation revoked.')} />}
      {loading && <p className="text-[11px] text-[#5A6275]">Refreshing…</p>}
    </ApiPage>
  );
};

function ProgramCard({ program }: { program: GrantProgramRecord }) {
  const fundName = typeof program.fund === 'string' ? program.fund : `${program.fund.code} · ${program.fund.name}`;
  return <ApiRecordCard title={`${program.code} · ${program.name}`} status={program.status} subtitle={`${fundName} · Budget ${money(program.budgetMinor, program.currency)}`} />;
}

function AwardCard({ award }: { award: GrantAwardRecord }) {
  const startupName = typeof award.startup === 'string' ? award.startup : award.startup.name;
  return <ApiRecordCard title={startupName} status={award.status} subtitle={`Award ${money(award.awardedAmountMinor, award.currency)} · scheduled ${money(award.scheduledAmountMinor, award.currency)}`} />;
}

function SubmissionCard({ submission }: { submission: TrancheSubmission }) {
  const award = typeof submission.grantAward === 'string' ? submission.grantAward : submission.grantAward._id;
  const tranche = typeof submission.tranche === 'string' ? submission.tranche : `${submission.tranche.sequence}: ${submission.tranche.milestone}`;
  return <ApiRecordCard title={`Submission v${submission.version}`} status={submission.status} subtitle={`Award ${award} · tranche ${tranche}`} />;
}

function ProgramsPanel({ canManage, funds, programs, busy, onCreateFund, onCreateProgram, onStatus }: {
  canManage: boolean;
  funds: InstitutionFund[];
  programs: GrantProgramRecord[];
  busy: boolean;
  onCreateFund: (input: { name: string; code: string; currency: string; totalAmountMinor: number }) => Promise<void>;
  onCreateProgram: (input: Parameters<typeof createGrantProgram>[2]) => Promise<void>;
  onStatus: (programId: string, status: GrantProgramRecord['status']) => Promise<void>;
}) {
  const [fundName, setFundName] = useState('');
  const [fundCode, setFundCode] = useState('');
  const [fundCurrency, setFundCurrency] = useState('USD');
  const [fundAmount, setFundAmount] = useState('');
  const [fundId, setFundId] = useState('');
  const [programCode, setProgramCode] = useState('');
  const [programName, setProgramName] = useState('');
  const [programDescription, setProgramDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  return <div className="space-y-4">
    {!canManage && <ApiNotice>Program and fund changes are limited to grant program managers.</ApiNotice>}
    {canManage && <>
    <ApiPanel title="Create fund">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreateFund({ name: fundName.trim(), code: fundCode.trim(), currency: fundCurrency, totalAmountMinor: amountToMinorUnits(fundAmount, fundCurrency) }); setFundName(''); setFundCode(''); setFundAmount(''); }}>
        <ApiField label="Fund name" value={fundName} onChange={setFundName} required />
        <ApiField label="Fund code" value={fundCode} onChange={setFundCode} required />
        <ApiField label="Currency" value={fundCurrency} onChange={setFundCurrency} required />
        <ApiField label={`Total amount (${fundCurrency})`} type="number" min="0.01" step={amountInputStep(fundCurrency)} value={fundAmount} onChange={setFundAmount} required />
        <ApiSubmitButton disabled={busy}>Create fund</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Create program">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreateProgram({ fundId, code: programCode.trim(), name: programName.trim(), description: programDescription.trim() || undefined, budgetMinor: amountToMinorUnits(budget, currency), currency, applicationOpensAt: opensAt || undefined, applicationClosesAt: closesAt || undefined }); setProgramCode(''); setProgramName(''); setProgramDescription(''); setBudget(''); setOpensAt(''); setClosesAt(''); }}>
        <ApiSelect label="Fund" value={fundId} onChange={setFundId} options={[{ value: '', label: 'Select a fund' }, ...funds.map((fund) => ({ value: fund._id, label: `${fund.code} · ${fund.name}` }))]} required />
        <ApiField label="Program code" value={programCode} onChange={setProgramCode} required />
        <ApiField label="Program name" value={programName} onChange={setProgramName} required />
        <ApiField label="Description" value={programDescription} onChange={setProgramDescription} />
        <ApiField label={`Master budget (${currency})`} type="number" min="0.01" step={amountInputStep(currency)} value={budget} onChange={setBudget} required />
        <ApiField label="Currency" value={currency} onChange={setCurrency} required />
        <ApiField label="Applications open (optional)" type="datetime-local" value={opensAt} onChange={setOpensAt} />
        <ApiField label="Applications close (optional)" type="datetime-local" value={closesAt} onChange={setClosesAt} />
        <ApiSubmitButton disabled={busy || funds.length === 0}>Create program</ApiSubmitButton>
      </form>
      {!funds.length && <p className="mt-2 text-[11px] text-[#9B1C1C]">Create a fund before creating a grant program.</p>}
    </ApiPanel>
    </>}
    <ApiPanel title="Funds">{funds.length ? <div className="space-y-2">{funds.map((fund) => <ApiRecordCard key={fund._id} title={`${fund.code} · ${fund.name}`} status={fund.status} subtitle={`Total ${money(fund.totalAmountMinor, fund.currency)} · allocated ${money(fund.allocatedBudgetMinor, fund.currency)}`} />)}</div> : <ApiEmpty>No funds have been configured.</ApiEmpty>}</ApiPanel>
    <ApiPanel title="Programs">{programs.length ? <div className="space-y-2">{programs.map((program) => <ApiRecordCard key={program._id} title={`${program.code} · ${program.name}`} status={program.status} subtitle={`Budget ${money(program.budgetMinor, program.currency)} · allocated ${money(program.allocatedAmountMinor, program.currency)}`} actions={canManage ? <ApiSelect label="Status" value={program.status} onChange={(value) => void onStatus(program._id, value as GrantProgramRecord['status'])} options={['draft', 'open', 'closed', 'archived'].map((value) => ({ value, label: value }))} /> : undefined} />)}</div> : <ApiEmpty>No grant programs have been created.</ApiEmpty>}</ApiPanel>
  </div>;
}

function GrantSetupPanel({ canManage, accessToken, institutionId, programs, awards, tranches, programId, awardId, busy, onProgramChange, onAwardChange, onCreateAward, onCreateTranche }: {
  canManage: boolean;
  accessToken: string;
  institutionId: string;
  programs: GrantProgramRecord[];
  awards: GrantAwardRecord[];
  tranches: TrancheRecord[];
  programId: string;
  awardId: string;
  busy: boolean;
  onProgramChange: (value: string) => void;
  onAwardChange: (value: string) => void;
  onCreateAward: (input: Parameters<typeof createGrantAward>[3]) => Promise<void>;
  onCreateTranche: (input: Parameters<typeof createAwardTranche>[3]) => Promise<void>;
}) {
  const [startupId, setStartupId] = useState('');
  const [startupSearch, setStartupSearch] = useState('');
  const [startups, setStartups] = useState<InstitutionStartup[]>([]);
  const [selectedStartup, setSelectedStartup] = useState<InstitutionStartup | null>(null);
  const [isLoadingStartups, setIsLoadingStartups] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sequence, setSequence] = useState('1');
  const [trancheAmount, setTrancheAmount] = useState('');
  const [milestone, setMilestone] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const selectedProgram = programs.find((program) => program._id === programId);
  const selectedAward = awards.find((award) => award._id === awardId);
  const currency = selectedProgram?.currency ?? 'USD';

  useEffect(() => {
    setStartupId('');
    setSelectedStartup(null);
    setAmount('');
  }, [programId]);

  useEffect(() => {
    if (!canManage || !programId) {
      setStartups([]);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setIsLoadingStartups(true);
      setStartupError(null);
      listActiveInstitutionStartups(accessToken, institutionId, startupSearch)
        .then((result) => {
          if (active) setStartups(result.startups);
        })
        .catch((requestError: unknown) => {
          if (active) {
            setStartupError(
              requestError instanceof Error
                ? requestError.message
                : 'Could not load active startups.'
            );
          }
        })
        .finally(() => {
          if (active) setIsLoadingStartups(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [accessToken, canManage, institutionId, programId, startupSearch]);

  const startupOptions = selectedStartup && !startups.some((startup) => startup._id === selectedStartup._id)
    ? [selectedStartup, ...startups]
    : startups;

  return <div className="space-y-4">
    <ApiSelect label="Grant program" value={programId} onChange={onProgramChange} options={[{ value: '', label: 'Select a program' }, ...programs.map((program) => ({ value: program._id, label: `${program.code} · ${program.name}` }))]} />
    {programId && <>
      {canManage && <ApiPanel title="Award a startup" description="Search active startup workspaces and assign an award from this program's remaining budget.">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreateAward({ startupId: startupId.trim(), awardedAmountMinor: amountToMinorUnits(amount, currency), currency, startDate: startDate || undefined, endDate: endDate || undefined }); setStartupId(''); setSelectedStartup(null); setAmount(''); setStartDate(''); setEndDate(''); }}>
          <ApiField label="Search startups" value={startupSearch} onChange={setStartupSearch} placeholder="Search by name, legal name, or slug" />
          <ApiSelect
            label="Startup"
            value={startupId}
            onChange={(value) => {
              setStartupId(value);
              setSelectedStartup(startupOptions.find((startup) => startup._id === value) ?? null);
            }}
            options={[
              { value: '', label: isLoadingStartups ? 'Loading startups…' : 'Select a startup' },
              ...startupOptions.map((startup) => ({
                value: startup._id,
                label: `${startup.name} · ${startup.slug} · ${startup.country}`,
              })),
            ]}
            required
          />
          {startupError && <p role="alert" className="text-xs text-[#9B1C1C] sm:col-span-2">{startupError}</p>}
          {!isLoadingStartups && !startupError && startups.length === 0 && (
            <p className="text-xs text-[#5A6275] sm:col-span-2">No active startups match this search.</p>
          )}
          <ApiField label={`Award amount (${currency})`} type="number" min={amountInputStep(currency)} step={amountInputStep(currency)} value={amount} onChange={setAmount} required />
          <ApiField label="Start date (optional)" type="date" value={startDate} onChange={setStartDate} />
          <ApiField label="End date (optional)" type="date" value={endDate} onChange={setEndDate} />
          <ApiSubmitButton disabled={busy || !selectedProgram || selectedProgram.status !== 'open'}>Create award</ApiSubmitButton>
        </form>
        {selectedProgram?.status !== 'open' && <ApiNotice>Open this grant program before assigning a startup.</ApiNotice>}
      </ApiPanel>}
      <ApiPanel title="Program awards">{awards.length ? <div className="space-y-2">{awards.map((award) => <ApiRecordCard key={award._id} title={typeof award.startup === 'string' ? award.startup : award.startup.name} status={award.status} subtitle={`${award._id} · ${money(award.awardedAmountMinor, award.currency)}`} actions={<button type="button" onClick={() => onAwardChange(award._id)} className={`rounded-md border px-3 py-1.5 text-[11px] font-medium ${awardId === award._id ? 'border-[#0E6466] text-[#0E6466]' : 'border-[#DDD8CC] text-[#16213A]'}`}>Manage tranches</button>} />)}</div> : <ApiEmpty>No awards have been created for this program.</ApiEmpty>}</ApiPanel>
    </>}
    {awardId && <ApiPanel title="Schedule tranche">
      {!canManage && <ApiNotice>Only grant program managers can schedule tranches.</ApiNotice>}
      {canManage && <>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreateTranche({ sequence: Math.round(Number(sequence)), amountMinor: amountToMinorUnits(trancheAmount, selectedAward?.currency ?? currency), milestone: milestone.trim(), plannedDate: plannedDate || undefined }); setMilestone(''); setTrancheAmount(''); }}>
        <ApiField label="Sequence" type="number" min="1" step="1" value={sequence} onChange={setSequence} required />
        <ApiField label={`Amount (${selectedAward?.currency ?? currency})`} type="number" min={amountInputStep(selectedAward?.currency ?? currency)} step={amountInputStep(selectedAward?.currency ?? currency)} value={trancheAmount} onChange={setTrancheAmount} required />
        <ApiField label="Milestone" value={milestone} onChange={setMilestone} required />
        <ApiField label="Planned date" type="date" value={plannedDate} onChange={setPlannedDate} />
        <ApiSubmitButton disabled={busy}>Schedule tranche</ApiSubmitButton>
      </form>
      </>}
      <div className="mt-4 space-y-2">{tranches.map((tranche) => <ApiRecordCard key={tranche._id} title={`${tranche.sequence}. ${tranche.milestone}`} status={tranche.status} subtitle={`${money(tranche.amountMinor, selectedAward?.currency ?? currency)} · ${tranche.plannedDate ? new Date(tranche.plannedDate).toLocaleDateString() : 'No date'}`} />)}</div>
    </ApiPanel>}
  </div>;
}

function ReviewPanel({ canReview, submissions, busy, onReview }: { canReview: boolean; submissions: TrancheSubmission[]; busy: boolean; onReview: (submissionId: string, input: Parameters<typeof reviewSubmission>[3]) => Promise<void> }) {
  const [comments, setComments] = useState<Record<string, string>>({});
  const [targetModels, setTargetModels] = useState<Record<string, 'TrancheSubmission' | 'Expense' | 'MilestoneDeliverable'>>({});
  const [targetIds, setTargetIds] = useState<Record<string, string>>({});
  return <ApiPanel title="Submissions to review">
    {!canReview && <ApiNotice>Financial reviewer permissions are required to submit a review decision.</ApiNotice>}
    {submissions.length ? <div className="space-y-3">{submissions.map((submission) => <div key={submission._id} className="rounded-lg border border-[#EEEAE2] p-3">
      <SubmissionCard submission={submission} />
      <p className="mt-2 break-all text-[10px] text-[#5A6275]">Submission ID: {submission._id}</p>
      <p className="mt-1 break-all text-[10px] text-[#5A6275]">
        Expense IDs: {submission.expenses.map((expense) => typeof expense === 'string' ? expense : expense._id).join(', ') || 'none'}
      </p>
      <p className="mt-1 break-all text-[10px] text-[#5A6275]">
        Deliverable IDs: {submission.deliverables.map((item) => typeof item === 'string' ? item : item._id).join(', ') || 'none'}
      </p>
      {canReview && <div className="mt-3 flex flex-wrap items-end gap-2">
        <ApiSelect
          label="Review target"
          value={targetModels[submission._id] ?? 'TrancheSubmission'}
          onChange={(value) => setTargetModels((current) => ({ ...current, [submission._id]: value as 'TrancheSubmission' | 'Expense' | 'MilestoneDeliverable' }))}
          options={[
            { value: 'TrancheSubmission', label: 'Submission' },
            { value: 'Expense', label: 'Expense' },
            { value: 'MilestoneDeliverable', label: 'Deliverable' },
          ]}
        />
        <ApiField label="Target record ID" value={targetIds[submission._id] ?? submission._id} onChange={(value) => setTargetIds((current) => ({ ...current, [submission._id]: value }))} required />
        <ApiField label="Review comment" value={comments[submission._id] ?? ''} onChange={(value) => setComments((current) => ({ ...current, [submission._id]: value }))} />
        {(['approved', 'changes_requested', 'rejected'] as const).map((decision) => <button key={decision} type="button" disabled={busy} onClick={() => void onReview(submission._id, { targetModel: targetModels[submission._id] ?? 'TrancheSubmission', targetId: targetIds[submission._id]?.trim() || submission._id, decision, comment: comments[submission._id]?.trim() || undefined })} className="rounded-md border border-[#DDD8CC] px-3 py-2 text-[11px] font-medium text-[#16213A] disabled:opacity-60">{decision.replaceAll('_', ' ')}</button>)}
      </div>}
    </div>)}</div> : <ApiEmpty>No submissions are currently awaiting review.</ApiEmpty>}
  </ApiPanel>;
}

function ApprovalPanel({ canApprove, submissions, busy, onSignoff }: { canApprove: boolean; submissions: TrancheSubmission[]; busy: boolean; onSignoff: (submissionId: string, input: Parameters<typeof createDisbursementSignoff>[3]) => Promise<void> }) {
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submissionId, setSubmissionId] = useState('');
  const [comment, setComment] = useState('');
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  return <div className="space-y-4">
    {canApprove && <ApiPanel title="Record committee signoff">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        void onSignoff(submissionId.trim(), { decision, comment: comment.trim() || undefined });
        setSubmissionId('');
        setComment('');
      }}>
        <ApiField label="Submission ID" value={submissionId} onChange={setSubmissionId} required />
        <ApiField label="Comment (optional)" value={comment} onChange={setComment} />
        <ApiSelect label="Decision" value={decision} onChange={(value) => setDecision(value as 'approved' | 'rejected')} options={['approved', 'rejected'].map((value) => ({ value, label: value }))} />
        <ApiSubmitButton disabled={busy}>Record signoff</ApiSubmitButton>
      </form>
      <p className="mt-2 text-[11px] text-[#5A6275]">Submission IDs can be provided by the grant program manager.</p>
    </ApiPanel>}
    <ApiPanel title="Committee signoffs">
      {!canApprove && <ApiNotice>Committee approver permissions are required to record a signoff.</ApiNotice>}
      {submissions.length ? <div className="space-y-3">{submissions.map((submission) => <div key={submission._id} className="rounded-lg border border-[#EEEAE2] p-3"><SubmissionCard submission={submission} />{canApprove && <><ApiField label="Signoff comment" value={comments[submission._id] ?? ''} onChange={(value) => setComments((current) => ({ ...current, [submission._id]: value }))} /><div className="mt-2 flex gap-2">{(['approved', 'rejected'] as const).map((decision) => <button key={decision} type="button" disabled={busy} onClick={() => void onSignoff(submission._id, { decision, comment: comments[submission._id]?.trim() || undefined })} className="rounded-md border border-[#DDD8CC] px-3 py-2 text-[11px] font-medium text-[#16213A] disabled:opacity-60">{decision}</button>)}</div></>}</div>)}</div> : <ApiEmpty>No submissions are available to list. Enter a submission ID above if one was provided.</ApiEmpty>}
    </ApiPanel>
  </div>;
}

function ReconciliationPanel({ canReconcile, submissions, busy, onReconcile }: { canReconcile: boolean; submissions: TrancheSubmission[]; busy: boolean; onReconcile: (submissionId: string, input: Parameters<typeof reconcileDisbursement>[3]) => Promise<void> }) {
  const [paymentReference, setPaymentReference] = useState('');
  const [amountMinor, setAmountMinor] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [submissionId, setSubmissionId] = useState('');
  return <div className="space-y-4">
    <ApiPanel title="Record disbursement">
      {!canReconcile && <ApiNotice>Grant program manager permissions are required to reconcile payments.</ApiNotice>}
      {canReconcile && <>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onReconcile(submissionId, { paymentReference: paymentReference.trim(), amountMinor: Math.round(Number(amountMinor)), currency, paymentDate }); setPaymentReference(''); setAmountMinor(''); }}>
        <ApiSelect label="Submission" value={submissionId} onChange={setSubmissionId} options={[{ value: '', label: 'Select a submission' }, ...submissions.map((item) => ({ value: item._id, label: `v${item.version} · ${item.status} · ${item._id}` }))]} required />
        <ApiField label="Payment reference" value={paymentReference} onChange={setPaymentReference} required />
        <ApiField label="Amount (minor units)" type="number" min="1" step="1" value={amountMinor} onChange={setAmountMinor} required />
        <ApiField label="Currency" value={currency} onChange={setCurrency} required />
        <ApiField label="Payment date" type="date" value={paymentDate} onChange={setPaymentDate} required />
        <ApiSubmitButton disabled={busy || submissions.length === 0}>Record payment</ApiSubmitButton>
      </form>
      </>}
    </ApiPanel>
    <ApiPanel title="Eligible submissions">{submissions.length ? <div className="space-y-2">{submissions.map((item) => <SubmissionCard key={item._id} submission={item} />)}</div> : <ApiEmpty>No submissions are available for reconciliation.</ApiEmpty>}</ApiPanel>
  </div>;
}

function InstitutionTeamPanel({ canManage, members, invitations, busy, onInvite, onUpdate, onRevoke }: {
  canManage: boolean;
  members: InstitutionMembership[];
  invitations: InstitutionInvitationRecord[];
  busy: boolean;
  onInvite: (input: { email: string; role: InstitutionMembership['role'] }) => Promise<void>;
  onUpdate: (membershipId: string, input: { role?: InstitutionMembership['role']; status?: InstitutionMembership['status'] }) => Promise<void>;
  onRevoke: (invitationId: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InstitutionMembership['role']>('financial_reviewer');
  return <div className="space-y-4">
    {canManage && <ApiPanel title="Invite team member">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onInvite({ email: email.trim(), role }); setEmail(''); }}>
        <ApiField label="Email address" type="email" value={email} onChange={setEmail} required />
        <ApiSelect label="Workspace role" value={role} onChange={(value) => setRole(value as InstitutionMembership['role'])} options={[
          { value: 'grant_program_manager', label: 'Grant program manager' },
          { value: 'financial_reviewer', label: 'Financial reviewer' },
          { value: 'committee_approver', label: 'Committee approver' },
        ]} />
        <ApiSubmitButton disabled={busy}>Send invitation</ApiSubmitButton>
      </form>
    </ApiPanel>}
    {!canManage && <ApiNotice>Only grant program managers can invite members or update institution memberships.</ApiNotice>}
    <ApiPanel title="Members">{members.length ? <div className="space-y-2">{members.map((member) => {
      const user = member.user;
      return <ApiRecordCard key={member._id} title={user?.name ?? 'Institution member'} status={member.status} subtitle={user?.email ?? member._id} actions={canManage ? <div className="flex flex-wrap gap-2"><ApiSelect label="Role" value={member.role} onChange={(value) => void onUpdate(member._id, { role: value as InstitutionMembership['role'] })} options={['grant_program_manager', 'financial_reviewer', 'committee_approver'].map((value) => ({ value, label: value.replaceAll('_', ' ') }))} /><ApiSelect label="Status" value={member.status} onChange={(value) => void onUpdate(member._id, { status: value as InstitutionMembership['status'] })} options={['active', 'suspended'].map((value) => ({ value, label: value }))} /></div> : undefined} />;
    })}</div> : <ApiEmpty>No institution memberships are available.</ApiEmpty>}</ApiPanel>
    {canManage && <ApiPanel title="Pending invitations">{invitations.length ? <div className="space-y-2">{invitations.map((invitation) => <ApiRecordCard key={invitation._id} title={invitation.email} status={invitation.role} subtitle={`Expires ${new Date(invitation.expiresAt).toLocaleDateString()}`} actions={<button type="button" disabled={busy} onClick={() => void onRevoke(invitation._id)} className="rounded-md border border-[#DDD8CC] px-3 py-1.5 text-[11px] font-medium text-[#16213A] disabled:opacity-60">Revoke</button>} />)}</div> : <ApiEmpty>No pending invitations.</ApiEmpty>}</ApiPanel>}
  </div>;
}
