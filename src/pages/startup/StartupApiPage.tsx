import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  acceptGrantAward,
  createActivityLog,
  createDeliverable,
  createExpense,
  createJournalEntry,
  createLedgerAccount,
  createTeamTask,
  downloadStartupEvidence,
  listActivityLogs,
  listDeliverables,
  listExpenses,
  listJournalEntries,
  listLedgerAccounts,
  listStartupEvidence,
  listStartupGrants,
  listStartupSubmissions,
  listStartupTranches,
  listTeamTasks,
  postJournalEntry,
  submitTranchePackage,
  updateTeamTaskStatus,
  uploadStartupEvidence,
  type ActivityRecord,
  type DeliverableRecord,
  type ExpenseRecord,
  type EvidenceRecord,
  type JournalEntry,
  type LedgerAccount,
  type StartupGrant,
  type TeamTask,
  type TrancheRecord,
  type TrancheSubmission,
  WorkflowApiError,
} from '../../api/workflows';
import { useApp } from '../../context/AppContext';
import { StartupWorkspaceManagement } from './StartupWorkspaceManagement';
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
type AccountType = LedgerAccount['accountType'];
type EvidenceCategory = 'receipt' | 'invoice' | 'bank_statement' | 'deliverable' | 'agreement' | 'other';

const evidenceCategories: Array<{ value: EvidenceCategory; label: string }> = [
  { value: 'receipt', label: 'Receipt' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'bank_statement', label: 'Bank statement' },
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'agreement', label: 'Agreement' },
  { value: 'other', label: 'Other' },
];

const pageText: Record<string, { title: string; description: string }> = {
  dashboard: { title: 'Startup dashboard', description: 'Live workspace records from the grants, accounting, evidence, and operations APIs.' },
  'chart-of-accounts': { title: 'Chart of accounts', description: 'Manage the startup ledger accounts used by journal entries.' },
  journal: { title: 'Journal entries', description: 'Create balanced draft journal entries and post them to the ledger.' },
  ledger: { title: 'General ledger', description: 'Review posted journal entries and recorded expenses from the API.' },
  'accounting-ledger': { title: 'Accounting ledger', description: 'Review posted journal entries and recorded expenses from the API.' },
  expenses: { title: 'Expenses', description: 'Record grant-related expenses against posted journal entries.' },
  'activity-log': { title: 'Activity log', description: 'Create and review dated workspace activity records.' },
  grants: { title: 'My grants', description: 'Review grant awards linked to this startup workspace.' },
  'grant-offer': { title: 'Grant offers', description: 'Review and accept awards offered to this startup.' },
  tranches: { title: 'Tranche workspace', description: 'Review scheduled tranches and their submission status.' },
  evidence: { title: 'Evidence vault', description: 'Upload, list, and download evidence stored by the backend.' },
  milestones: { title: 'Milestones & deliverables', description: 'Create deliverables for grant tranches and attach evidence.' },
  submissions: { title: 'Submissions', description: 'Submit selected expenses and deliverables for a tranche review.' },
  team: { title: 'Team tasks', description: 'Create and update workspace tasks using the startup task API.' },
};

function messageOf(error: unknown): string {
  return error instanceof WorkflowApiError || error instanceof Error
    ? error.message
    : 'The request could not be completed.';
}

function money(amountMinor: number, currency: string): string {
  return `${(amountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function commaIds(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

export const StartupApiPage: React.FC<Props> = ({ section }) => {
  const { accessToken, currentUser } = useApp();
  const startupId = currentUser.organizationId;
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [grants, setGrants] = useState<StartupGrant[]>([]);
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [tranches, setTranches] = useState<TrancheRecord[]>([]);
  const [deliverables, setDeliverables] = useState<DeliverableRecord[]>([]);
  const [submissions, setSubmissions] = useState<TrancheSubmission[]>([]);
  const [awardId, setAwardId] = useState('');
  const [trancheId, setTrancheId] = useState('');

  const selectedAward = grants.find((grant) => grant._id === awardId);
  const selectedTranche = tranches.find((tranche) => tranche._id === trancheId);
  const selectableAwards = useMemo(() => grants.filter((grant) => grant.status !== 'offered' || section === 'grant-offer'), [grants, section]);

  const loadData = useCallback(async () => {
    if (!accessToken || !startupId) return;
    setLoading(true);
    setError(null);
    try {
      const needsGrants = ['dashboard', 'grants', 'grant-offer', 'tranches', 'milestones', 'submissions'].includes(section);
      const needsAccounts = ['dashboard', 'chart-of-accounts', 'journal', 'ledger', 'accounting-ledger', 'expenses'].includes(section);
      const needsJournals = ['dashboard', 'journal', 'ledger', 'accounting-ledger', 'expenses'].includes(section);
      const needsExpenses = ['dashboard', 'ledger', 'accounting-ledger', 'expenses', 'submissions'].includes(section);
      const needsEvidence = ['dashboard', 'evidence', 'milestones', 'expenses', 'submissions'].includes(section);
      const requests: Array<Promise<void>> = [];
      if (needsGrants) requests.push(listStartupGrants(accessToken, startupId).then((result) => setGrants(result.awards)));
      if (needsAccounts) requests.push(listLedgerAccounts(accessToken, startupId).then((result) => setAccounts(result.accounts)));
      if (needsJournals) requests.push(listJournalEntries(accessToken, startupId).then((result) => setJournals(result.entries)));
      if (needsExpenses) requests.push(listExpenses(accessToken, startupId).then((result) => setExpenses(result.expenses)));
      if (needsEvidence) requests.push(listStartupEvidence(accessToken, startupId).then((result) => setEvidence(result.evidence)));
      if (section === 'dashboard' || section === 'activity-log') {
        requests.push(listActivityLogs(accessToken, startupId).then((result) => setActivities(result.activities)));
      }
      if (section === 'dashboard' || section === 'team') {
        requests.push(listTeamTasks(accessToken, startupId).then((result) => setTasks(result.tasks)));
      }
      await Promise.all(requests);
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setLoading(false);
    }
  }, [accessToken, section, startupId]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  useEffect(() => {
    if (!accessToken || !startupId || !awardId || !['tranches', 'milestones', 'submissions'].includes(section)) {
      setTranches([]);
      setSubmissions([]);
      setDeliverables([]);
      return;
    }
    let active = true;
    const fetchAwardData = async () => {
      setError(null);
      try {
        const [trancheResult, submissionResult] = await Promise.all([
          listStartupTranches(accessToken, startupId, awardId),
          section === 'submissions' ? listStartupSubmissions(accessToken, startupId, awardId) : Promise.resolve({ submissions: [] }),
        ]);
        if (!active) return;
        setTranches(trancheResult.tranches);
        setSubmissions(submissionResult.submissions);
        if (trancheId && !trancheResult.tranches.some((tranche) => tranche._id === trancheId)) setTrancheId('');
      } catch (requestError) {
        if (active) setError(messageOf(requestError));
      }
    };
    void fetchAwardData();
    return () => { active = false; };
  }, [accessToken, startupId, awardId, section]);

  useEffect(() => {
    if (!accessToken || !startupId || !awardId || !trancheId || !['milestones', 'submissions'].includes(section)) {
      setDeliverables([]);
      return;
    }
    let active = true;
    void listDeliverables(accessToken, startupId, awardId, trancheId)
      .then((result) => { if (active) setDeliverables(result.deliverables); })
      .catch((requestError: unknown) => { if (active) setError(messageOf(requestError)); });
    return () => { active = false; };
  }, [accessToken, startupId, awardId, trancheId, section, refreshKey]);

  const perform = async (action: () => Promise<unknown>, successMessage: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(messageOf(requestError));
    } finally {
      setBusy(false);
    }
  };

  const title = pageText[section]?.title ?? 'Startup workspace';
  const description = pageText[section]?.description ?? 'Startup workspace data.';
  if (!accessToken || !startupId) {
    return (
      <ApiPage title={title} description={description}>
        <ApiEmpty>This account has no startup workspace yet. Sign in to retry automatic workspace setup.</ApiEmpty>
      </ApiPage>
    );
  }

  return (
    <ApiPage title={title} description={description}>
      {error && <ApiNotice kind="error">{error}</ApiNotice>}
      {notice && <ApiNotice>{notice}</ApiNotice>}
      {loading && <p className="text-xs text-[#5A6275]">Loading live workspace data…</p>}
      {section === 'dashboard' && (
        <div className="space-y-8">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['Grant awards', grants.length],
              ['Ledger accounts', accounts.length],
              ['Journal entries', journals.length],
              ['Open tasks', tasks.filter((task) => task.status !== 'completed' && task.status !== 'cancelled').length],
            ].map(([label, count]) => (
              <ApiPanel key={label} title={String(label)}>
                <p className="text-2xl font-semibold text-[#16213A]">{count}</p>
              </ApiPanel>
            ))}
            <ApiPanel title="Recent grants">
              {grants.length ? grants.slice(0, 3).map((grant) => (
                <ApiRecordCard key={grant._id} title={grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : 'Grant award'} status={grant.status} subtitle={money(grant.awardedAmountMinor, grant.currency)} />
              )) : <ApiEmpty>No grant awards are linked to this workspace yet.</ApiEmpty>}
            </ApiPanel>
            <ApiPanel title="Upcoming tasks">
              {tasks.length ? tasks.slice(0, 3).map((task) => <ApiRecordCard key={task._id} title={task.title} status={task.status} subtitle={task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'} />) : <ApiEmpty>No tasks have been created.</ApiEmpty>}
            </ApiPanel>
          </div>
          <StartupWorkspaceManagement />
        </div>
      )}
      {section === 'grants' && (
        <ApiPanel title="Grant awards">
          {grants.length ? <div className="space-y-2">{grants.map((grant) => <GrantCard key={grant._id} grant={grant} />)}</div> : <ApiEmpty>No grant awards are linked to this startup.</ApiEmpty>}
        </ApiPanel>
      )}
      {section === 'grant-offer' && (
        <ApiPanel title="Offered grants" description="Accepting an offer updates the award status through the backend.">
          {grants.filter((grant) => grant.status === 'offered').length ? (
            <div className="space-y-2">{grants.filter((grant) => grant.status === 'offered').map((grant) => (
              <GrantCard key={grant._id} grant={grant} action={<button type="button" disabled={busy} onClick={() => void perform(() => acceptGrantAward(accessToken, startupId, grant._id), 'Grant offer accepted.')} className="rounded-md bg-[#0E6466] px-3 py-2 text-[11px] font-medium text-white disabled:opacity-60">Accept offer</button>} />
            ))}</div>
          ) : <ApiEmpty>There are no pending grant offers.</ApiEmpty>}
        </ApiPanel>
      )}
      {section === 'chart-of-accounts' && <AccountsPanel accounts={accounts} busy={busy} onCreate={(input) => perform(() => createLedgerAccount(accessToken, startupId, input), 'Ledger account created.')} />}
      {section === 'journal' && <JournalPanel accounts={accounts} entries={journals} grants={grants} busy={busy} onCreate={(input) => perform(() => createJournalEntry(accessToken, startupId, input), 'Draft journal entry created.')} onPost={(entryId) => perform(() => postJournalEntry(accessToken, startupId, entryId), 'Journal entry posted.')} />}
      {(section === 'ledger' || section === 'accounting-ledger') && (
        <div className="space-y-4">
          <ApiPanel title="Journal entries">{journals.length ? <div className="space-y-2">{journals.map((entry) => <ApiRecordCard key={entry._id} title={entry.description} status={entry.status} subtitle={`${new Date(entry.entryDate).toLocaleDateString()} · ${entry.lines.length} lines`} detail={entry.lines.map((line) => `${typeof line.account === 'string' ? line.account : `${line.account.code} ${line.account.name}`}: D ${money(line.debitMinor, entry.currency)} / C ${money(line.creditMinor, entry.currency)}`).join(' · ')} />)}</div> : <ApiEmpty>No journal entries are recorded.</ApiEmpty>}</ApiPanel>
          <ApiPanel title="Expenses">{expenses.length ? <div className="space-y-2">{expenses.map((expense) => <ApiRecordCard key={expense._id} title={expense.description} subtitle={`${expense.category} · ${new Date(expense.expenseDate).toLocaleDateString()}`} detail={money(expense.amountMinor, expense.currency)} />)}</div> : <ApiEmpty>No expenses are recorded.</ApiEmpty>}</ApiPanel>
        </div>
      )}
      {section === 'expenses' && <ExpensesPanel expenses={expenses} journals={journals} grants={grants} busy={busy} onCreate={(input) => perform(() => createExpense(accessToken, startupId, input), 'Expense recorded.')} />}
      {section === 'activity-log' && <ActivityPanel activities={activities} grants={grants} busy={busy} onCreate={(input) => perform(() => createActivityLog(accessToken, startupId, input), 'Activity added.')} />}
      {section === 'tranches' && (
        <div className="space-y-4">
          <AwardPicker grants={selectableAwards} value={awardId} onChange={(value) => { setAwardId(value); setTrancheId(''); }} />
          <ApiPanel title="Tranches">
            {!awardId ? <ApiEmpty>Select an award to see its tranche schedule.</ApiEmpty> : tranches.length ? <div className="space-y-2">{tranches.map((tranche) => <ApiRecordCard key={tranche._id} title={`Tranche ${tranche.sequence}: ${tranche.milestone}`} status={tranche.status} subtitle={`${money(tranche.amountMinor, selectedAward?.currency ?? 'USD')} · ${tranche.plannedDate ? new Date(tranche.plannedDate).toLocaleDateString() : 'No planned date'}`} />)}</div> : <ApiEmpty>No tranches have been scheduled for this award.</ApiEmpty>}
          </ApiPanel>
        </div>
      )}
      {section === 'evidence' && <EvidencePanel evidence={evidence} grants={grants} busy={busy} onUpload={(file, category, grantId) => perform(() => uploadStartupEvidence(accessToken, startupId, file, category, grantId), 'Evidence uploaded.')} onDownload={async (item) => {
        setError(null);
        try {
          const blob = await downloadStartupEvidence(accessToken, startupId, item._id);
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = item.originalFilename;
          link.click();
          URL.revokeObjectURL(url);
        } catch (requestError) { setError(messageOf(requestError)); }
      }} />}
      {section === 'milestones' && (
        <div className="space-y-4">
          <AwardPicker grants={selectableAwards} value={awardId} onChange={(value) => { setAwardId(value); setTrancheId(''); }} />
          {awardId && <ApiSelect label="Tranche" value={trancheId} onChange={setTrancheId} options={[{ value: '', label: 'Select a tranche' }, ...tranches.map((item) => ({ value: item._id, label: `${item.sequence}. ${item.milestone}` }))]} />}
          <DeliverablesPanel deliverables={deliverables} evidence={evidence} disabled={!awardId || !trancheId || busy} onCreate={(input) => perform(() => createDeliverable(accessToken, startupId, awardId, trancheId, input), 'Deliverable created.')} />
        </div>
      )}
      {section === 'submissions' && (
        <div className="space-y-4">
          <AwardPicker grants={selectableAwards} value={awardId} onChange={(value) => { setAwardId(value); setTrancheId(''); }} />
          {awardId && <ApiSelect label="Tranche" value={trancheId} onChange={setTrancheId} options={[{ value: '', label: 'Select a tranche' }, ...tranches.map((item) => ({ value: item._id, label: `${item.sequence}. ${item.milestone} (${item.status})` }))]} />}
          {awardId && trancheId && <SubmissionPanel expenses={expenses} deliverables={deliverables} submissions={submissions} selectedTranche={selectedTranche} busy={busy} onSubmit={(input) => perform(() => submitTranchePackage(accessToken, startupId, awardId, trancheId, input), 'Tranche package submitted for review.')} />}
        </div>
      )}
      {section === 'team' && <TasksPanel tasks={tasks} busy={busy} onCreate={(input) => perform(() => createTeamTask(accessToken, startupId, input), 'Task created.')} onStatus={(taskId, status) => perform(() => updateTeamTaskStatus(accessToken, startupId, taskId, status), 'Task status updated.')} />}
      {loading && <p className="text-[11px] text-[#5A6275]">Refreshing…</p>}
    </ApiPage>
  );
};

function GrantCard({ grant, action }: { grant: StartupGrant; action?: React.ReactNode }) {
  const programName = grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : 'Grant award';
  return <ApiRecordCard title={programName} status={grant.status} subtitle={`Awarded ${money(grant.awardedAmountMinor, grant.currency)} · scheduled ${money(grant.scheduledAmountMinor, grant.currency)}`} detail={grant.startDate ? `Start date: ${new Date(grant.startDate).toLocaleDateString()}` : undefined} actions={action} />;
}

function AwardPicker({ grants, value, onChange }: { grants: StartupGrant[]; value: string; onChange: (value: string) => void }) {
  return <ApiSelect label="Grant award" value={value} onChange={onChange} options={[{ value: '', label: 'Select a grant award' }, ...grants.map((grant) => ({ value: grant._id, label: `${grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : 'Award'} · ${grant.status}` }))]} />;
}

function AccountsPanel({ accounts, busy, onCreate }: { accounts: LedgerAccount[]; busy: boolean; onCreate: (input: { code: string; name: string; accountType: AccountType }) => Promise<void> }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('expense');
  return <div className="space-y-4">
    <ApiPanel title="Add ledger account">
      <form className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void onCreate({ code: code.trim(), name: name.trim(), accountType }); setCode(''); setName(''); }}>
        <ApiField label="Account code" value={code} onChange={setCode} required />
        <ApiField label="Name" value={name} onChange={setName} required />
        <ApiSelect label="Account type" value={accountType} onChange={(value) => setAccountType(value as AccountType)} options={['asset', 'liability', 'equity', 'income', 'expense'].map((value) => ({ value, label: value }))} />
        <ApiSubmitButton disabled={busy}>Create account</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Accounts">
      {accounts.length ? <div className="space-y-2">{accounts.map((account) => <ApiRecordCard key={account._id} title={`${account.code} · ${account.name}`} status={account.status} subtitle={account.accountType} />)}</div> : <ApiEmpty>No accounts are configured.</ApiEmpty>}
    </ApiPanel>
  </div>;
}

function JournalPanel({ accounts, entries, grants, busy, onCreate, onPost }: { accounts: LedgerAccount[]; entries: JournalEntry[]; grants: StartupGrant[]; busy: boolean; onCreate: (input: Parameters<typeof createJournalEntry>[2]) => Promise<void>; onPost: (entryId: string) => Promise<void> }) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [grantAwardId, setGrantAwardId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const activeAccounts = accounts.filter((account) => account.status === 'active');
  return <div className="space-y-4">
    <ApiPanel title="Create balanced journal entry" description="Enter the amount in minor currency units (for example, 12500 = 125.00).">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        const minor = Math.round(Number(amount));
        if (!Number.isSafeInteger(minor) || minor <= 0) {
          setFormError('Enter a positive amount in minor currency units, such as 5000 for $50.00.');
          return;
        }
        if (!debitAccountId || !creditAccountId) {
          setFormError('Select both a debit account and a credit account.');
          return;
        }
        if (debitAccountId === creditAccountId) {
          setFormError('Choose two different accounts for the debit and credit.');
          return;
        }
        setFormError(null);
        void onCreate({ entryDate, description: description.trim(), currency, grantAwardId: grantAwardId || undefined, lines: [{ accountId: debitAccountId, debitMinor: minor, creditMinor: 0 }, { accountId: creditAccountId, debitMinor: 0, creditMinor: minor }] });
        setDescription('');
        setAmount('');
      }}>
        <ApiField label="Date" type="date" value={entryDate} onChange={setEntryDate} required />
        <ApiField label="Description" value={description} onChange={setDescription} required />
        <ApiField label="Currency" value={currency} onChange={setCurrency} required />
        <ApiField label="Amount (minor units)" type="number" min="1" step="1" value={amount} onChange={setAmount} required />
        <ApiSelect label="Debit account" value={debitAccountId} onChange={setDebitAccountId} options={[{ value: '', label: 'Select account' }, ...activeAccounts.map((account) => ({ value: account._id, label: `${account.code} · ${account.name}` }))]} required />
        <ApiSelect label="Credit account" value={creditAccountId} onChange={setCreditAccountId} options={[{ value: '', label: 'Select account' }, ...activeAccounts.map((account) => ({ value: account._id, label: `${account.code} · ${account.name}` }))]} required />
        <ApiSelect label="Grant award (optional)" value={grantAwardId} onChange={setGrantAwardId} options={[{ value: '', label: 'Not grant-specific' }, ...grants.map((grant) => ({ value: grant._id, label: grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : grant._id }))]} />
        <ApiSubmitButton disabled={busy || activeAccounts.length < 2}>Create draft</ApiSubmitButton>
      </form>
      {formError && <ApiNotice kind="error">{formError}</ApiNotice>}
      {activeAccounts.length < 2 && <p className="mt-2 text-[11px] text-[#9B1C1C]">Configure at least two active accounts before creating a journal entry.</p>}
    </ApiPanel>
    <ApiPanel title="Journal entries">
      {entries.length ? <div className="space-y-2">{entries.map((entry) => <ApiRecordCard key={entry._id} title={entry.description} status={entry.status} subtitle={`${new Date(entry.entryDate).toLocaleDateString()} · ${entry.lines.length} lines`} actions={entry.status === 'draft' ? <button type="button" disabled={busy} onClick={() => void onPost(entry._id)} className="rounded-md border border-[#DDD8CC] px-3 py-1.5 text-[11px] font-medium text-[#16213A] disabled:opacity-60">Post</button> : undefined} />)}</div> : <ApiEmpty>No journal entries have been created.</ApiEmpty>}
    </ApiPanel>
  </div>;
}

function ExpensesPanel({ expenses, journals, grants, busy, onCreate }: { expenses: ExpenseRecord[]; journals: JournalEntry[]; grants: StartupGrant[]; busy: boolean; onCreate: (input: Parameters<typeof createExpense>[2]) => Promise<void> }) {
  const [journalEntryId, setJournalEntryId] = useState('');
  const [grantAwardId, setGrantAwardId] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [amountMinor, setAmountMinor] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceIds, setEvidenceIds] = useState('');
  return <div className="space-y-4">
    <ApiPanel title="Record expense">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        void onCreate({ journalEntryId, grantAwardId: grantAwardId || undefined, expenseDate, amountMinor: Math.round(Number(amountMinor)), currency, category: category.trim(), description: description.trim(), evidenceIds: commaIds(evidenceIds) });
        setDescription('');
        setAmountMinor('');
      }}>
        <ApiSelect label="Posted journal entry" value={journalEntryId} onChange={setJournalEntryId} options={[{ value: '', label: 'Select posted entry' }, ...journals.filter((entry) => entry.status === 'posted').map((entry) => ({ value: entry._id, label: `${entry.description} · ${new Date(entry.entryDate).toLocaleDateString()}` }))]} required />
        <ApiSelect label="Grant award (optional)" value={grantAwardId} onChange={setGrantAwardId} options={[{ value: '', label: 'Not grant-specific' }, ...grants.map((grant) => ({ value: grant._id, label: grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : grant._id }))]} />
        <ApiField label="Expense date" type="date" value={expenseDate} onChange={setExpenseDate} required />
        <ApiField label="Amount (minor units)" type="number" min="1" step="1" value={amountMinor} onChange={setAmountMinor} required />
        <ApiField label="Currency" value={currency} onChange={setCurrency} required />
        <ApiField label="Category" value={category} onChange={setCategory} required />
        <ApiField label="Description" value={description} onChange={setDescription} required className="sm:col-span-2" />
        <ApiField label="Evidence IDs (comma-separated, optional)" value={evidenceIds} onChange={setEvidenceIds} className="sm:col-span-2" />
        <ApiSubmitButton disabled={busy || !journals.some((entry) => entry.status === 'posted')}>Record expense</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Expenses">{expenses.length ? <div className="space-y-2">{expenses.map((expense) => <ApiRecordCard key={expense._id} title={expense.description} subtitle={`${expense.category} · ${new Date(expense.expenseDate).toLocaleDateString()}`} detail={money(expense.amountMinor, expense.currency)} />)}</div> : <ApiEmpty>No expenses are recorded.</ApiEmpty>}</ApiPanel>
  </div>;
}

function ActivityPanel({ activities, grants, busy, onCreate }: { activities: ActivityRecord[]; grants: StartupGrant[]; busy: boolean; onCreate: (input: Parameters<typeof createActivityLog>[2]) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [activityDate, setActivityDate] = useState(new Date().toISOString().slice(0, 10));
  const [grantAwardId, setGrantAwardId] = useState('');
  return <div className="space-y-4">
    <ApiPanel title="Add activity">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreate({ title: title.trim(), details: details.trim(), activityDate, grantAwardId: grantAwardId || undefined }); setTitle(''); setDetails(''); }}>
        <ApiField label="Title" value={title} onChange={setTitle} required />
        <ApiField label="Date" type="date" value={activityDate} onChange={setActivityDate} required />
        <ApiField label="Details" value={details} onChange={setDetails} required className="sm:col-span-2" />
        <ApiSelect label="Grant award (optional)" value={grantAwardId} onChange={setGrantAwardId} options={[{ value: '', label: 'Workspace activity' }, ...grants.map((grant) => ({ value: grant._id, label: grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : grant._id }))]} />
        <ApiSubmitButton disabled={busy}>Add activity</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Activity records">{activities.length ? <div className="space-y-2">{activities.map((activity) => <ApiRecordCard key={activity._id} title={activity.title} subtitle={`${new Date(activity.activityDate).toLocaleDateString()}${activity.createdBy ? ` · ${activity.createdBy.name}` : ''}`} detail={activity.details} />)}</div> : <ApiEmpty>No activity records are available.</ApiEmpty>}</ApiPanel>
  </div>;
}

function EvidencePanel({ evidence, grants, busy, onUpload, onDownload }: { evidence: EvidenceRecord[]; grants: StartupGrant[]; busy: boolean; onUpload: (file: File, category: string, grantId?: string) => Promise<void>; onDownload: (item: EvidenceRecord) => Promise<void> }) {
  const [category, setCategory] = useState('');
  const [grantAwardId, setGrantAwardId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  return <div className="space-y-4">
    <ApiPanel title="Upload evidence" description="Files are uploaded to backend storage; the browser does not create local sample evidence.">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (!file) return; void onUpload(file, category.trim(), grantAwardId || undefined); setFile(null); }}>
        <label className="block text-xs font-medium text-[#16213A]">File<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="mt-1 block w-full text-xs" /><span className="mt-1 block text-[11px] font-normal text-[#5A6275]">PDF, JPEG, or PNG; maximum 20 MB.</span></label>
        <ApiSelect label="Category" value={category} onChange={setCategory} required options={[{ value: '', label: 'Select a category' }, ...evidenceCategories]} />
        <ApiSelect label="Grant award (optional)" value={grantAwardId} onChange={setGrantAwardId} options={[{ value: '', label: 'Workspace evidence' }, ...grants.map((grant) => ({ value: grant._id, label: grant.grantProgram && typeof grant.grantProgram !== 'string' ? grant.grantProgram.name : grant._id }))]} />
        <ApiSubmitButton disabled={busy || !file}>Upload evidence</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Evidence files">{evidence.length ? <div className="space-y-2">{evidence.map((item) => <ApiRecordCard key={item._id} title={item.originalFilename} subtitle={`${item.category} · ${(item.sizeBytes / 1024).toFixed(1)} KB · ${new Date(item.createdAt).toLocaleDateString()}`} actions={<button type="button" onClick={() => void onDownload(item)} className="rounded-md border border-[#DDD8CC] px-3 py-1.5 text-[11px] font-medium text-[#16213A]">Download</button>} />)}</div> : <ApiEmpty>No evidence has been uploaded.</ApiEmpty>}</ApiPanel>
  </div>;
}

function DeliverablesPanel({ deliverables, evidence, disabled, onCreate }: { deliverables: DeliverableRecord[]; evidence: EvidenceRecord[]; disabled: boolean; onCreate: (input: Parameters<typeof createDeliverable>[4]) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceIds, setEvidenceIds] = useState('');
  return <div className="space-y-4">
    <ApiPanel title="Create deliverable">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreate({ title: title.trim(), description: description.trim(), evidenceIds: commaIds(evidenceIds) }); setTitle(''); setDescription(''); }}>
        <ApiField label="Title" value={title} onChange={setTitle} required />
        <ApiField label="Description" value={description} onChange={setDescription} required />
        <ApiSelect label="Evidence item" value={evidenceIds} onChange={setEvidenceIds} options={[{ value: '', label: 'No evidence attached' }, ...evidence.map((item) => ({ value: item._id, label: `${item.originalFilename} · ${item.category}` }))]} />
        <ApiSubmitButton disabled={disabled}>Create deliverable</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Deliverables">{deliverables.length ? <div className="space-y-2">{deliverables.map((item) => <ApiRecordCard key={item._id} title={item.title} status={item.status} subtitle={item.description} detail={`${item.evidence.length} evidence item(s)`} />)}</div> : <ApiEmpty>{disabled ? 'Select an award and tranche to see deliverables.' : 'No deliverables have been created for this tranche.'}</ApiEmpty>}</ApiPanel>
  </div>;
}

function SubmissionPanel({ expenses, deliverables, submissions, selectedTranche, busy, onSubmit }: { expenses: ExpenseRecord[]; deliverables: DeliverableRecord[]; submissions: TrancheSubmission[]; selectedTranche?: TrancheRecord; busy: boolean; onSubmit: (input: { expenseIds: string[]; deliverableIds: string[] }) => Promise<void> }) {
  const [expenseIds, setExpenseIds] = useState('');
  const [deliverableIds, setDeliverableIds] = useState('');
  const eligibleExpenses = expenses;
  return <div className="space-y-4">
    <ApiPanel title="Submit tranche package" description="Enter backend record IDs separated by commas. Eligible expenses: "><span>{eligibleExpenses.length}</span>
      {selectedTranche && <p className="mb-3 text-[11px] text-[#5A6275]">Tranche {selectedTranche.sequence}: {selectedTranche.milestone}</p>}
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onSubmit({ expenseIds: commaIds(expenseIds), deliverableIds: commaIds(deliverableIds) }); setExpenseIds(''); setDeliverableIds(''); }}>
        <ApiField label="Expense IDs" value={expenseIds} onChange={setExpenseIds} placeholder={expenses.map((item) => item._id).join(', ')} />
        <ApiField label="Deliverable IDs" value={deliverableIds} onChange={setDeliverableIds} placeholder={deliverables.map((item) => item._id).join(', ')} />
        <ApiSubmitButton disabled={busy || !selectedTranche}>Submit package</ApiSubmitButton>
      </form>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div><p className="mb-2 text-[11px] font-semibold text-[#16213A]">Available expenses</p>{expenses.length ? expenses.map((item) => <p key={item._id} className="break-all text-[10px] text-[#5A6275]">{item._id} · {item.description}</p>) : <p className="text-[10px] text-[#5A6275]">No expenses available.</p>}</div>
        <div><p className="mb-2 text-[11px] font-semibold text-[#16213A]">Available deliverables</p>{deliverables.length ? deliverables.map((item) => <p key={item._id} className="break-all text-[10px] text-[#5A6275]">{item._id} · {item.title}</p>) : <p className="text-[10px] text-[#5A6275]">No deliverables available for this tranche.</p>}</div>
      </div>
    </ApiPanel>
    <ApiPanel title="Previous submissions">{submissions.length ? <div className="space-y-2">{submissions.map((item) => <ApiRecordCard key={item._id} title={`Submission v${item.version}`} status={item.status} subtitle={new Date(item.submittedAt).toLocaleString()} detail={`${item.expenses.length} expense(s), ${item.deliverables.length} deliverable(s)`} />)}</div> : <ApiEmpty>No submissions exist for this award yet.</ApiEmpty>}</ApiPanel>
  </div>;
}

function TasksPanel({ tasks, busy, onCreate, onStatus }: { tasks: TeamTask[]; busy: boolean; onCreate: (input: Parameters<typeof createTeamTask>[2]) => Promise<void>; onStatus: (taskId: string, status: TeamTask['status']) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  return <div className="space-y-4">
    <ApiPanel title="Create task" description="Assign the task using a workspace member's user ID.">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void onCreate({ title: title.trim(), description: description.trim() || undefined, assignedTo: assignedTo.trim(), dueDate: dueDate || undefined }); setTitle(''); setDescription(''); }}>
        <ApiField label="Title" value={title} onChange={setTitle} required />
        <ApiField label="Assignee user ID" value={assignedTo} onChange={setAssignedTo} required />
        <ApiField label="Description" value={description} onChange={setDescription} />
        <ApiField label="Due date" type="date" value={dueDate} onChange={setDueDate} />
        <ApiSubmitButton disabled={busy}>Create task</ApiSubmitButton>
      </form>
    </ApiPanel>
    <ApiPanel title="Workspace tasks">{tasks.length ? <div className="space-y-2">{tasks.map((task) => <ApiRecordCard key={task._id} title={task.title} status={task.status} subtitle={`${typeof task.assignedTo === 'string' ? task.assignedTo : task.assignedTo.name} · ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}`} detail={task.description} actions={task.status !== 'completed' && task.status !== 'cancelled' ? <ApiSelect label="Task status" value={task.status} onChange={(value) => void onStatus(task._id, value as TeamTask['status'])} options={['open', 'in_progress', 'completed', 'cancelled'].map((value) => ({ value, label: value.replaceAll('_', ' ') }))} /> : undefined} />)}</div> : <ApiEmpty>No tasks have been created.</ApiEmpty>}</ApiPanel>
  </div>;
}
