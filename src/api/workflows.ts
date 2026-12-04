export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export interface StartupGrant {
  _id: string;
  startup: string | { _id: string; name: string; slug: string };
  grantProgram: string | { _id: string; name: string; code: string };
  awardedAmountMinor: number;
  scheduledAmountMinor: number;
  currency: string;
  status: 'offered' | 'active' | 'completed' | 'suspended' | 'terminated';
  startDate?: string;
  endDate?: string;
}

export interface TrancheRecord {
  _id: string;
  grantAward: string;
  sequence: number;
  amountMinor: number;
  milestone: string;
  plannedDate?: string;
  status: 'scheduled' | 'open' | 'completed' | 'cancelled';
}

export interface LedgerAccount {
  _id: string;
  code: string;
  name: string;
  accountType: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  status: 'active' | 'archived';
}

export interface JournalLine {
  account: string | { _id: string; code: string; name: string; accountType: string };
  debitMinor: number;
  creditMinor: number;
  memo?: string;
}

export interface JournalEntry {
  _id: string;
  entryDate: string;
  description: string;
  currency: string;
  grantAward?: string;
  lines: JournalLine[];
  status: 'draft' | 'posted' | 'void';
}

export interface ExpenseRecord {
  _id: string;
  grantAward?: string;
  journalEntry: string;
  expenseDate: string;
  amountMinor: number;
  currency: string;
  category: string;
  description: string;
  evidence: string[];
}

export interface EvidenceRecord {
  _id: string;
  category: string;
  originalFilename: string;
  sha256: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ActivityRecord {
  _id: string;
  title: string;
  details: string;
  activityDate: string;
  grantAward?: string | { _id: string; awardedAmountMinor: number; currency: string };
  createdBy?: { name: string; email: string };
}

export interface DeliverableRecord {
  _id: string;
  grantAward: string;
  tranche: string;
  title: string;
  description: string;
  status: 'draft' | 'submitted' | 'accepted' | 'rejected' | 'changes_requested';
  evidence: Array<string | { _id: string; originalFilename: string; category: string }>;
  submittedAt?: string;
}

export interface TeamTask {
  _id: string;
  title: string;
  description?: string;
  assignedTo: string | { _id: string; name: string; email: string };
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  dueDate?: string;
}

export interface TrancheSubmission {
  _id: string;
  grantAward: string | { _id: string; startup?: { name: string; slug: string } };
  tranche: string | { _id: string; sequence: number; amountMinor: number; milestone: string };
  version: number;
  expenses: Array<string | ExpenseRecord>;
  deliverables: Array<string | DeliverableRecord>;
  status: 'submitted' | 'in_review' | 'changes_requested' | 'approved' | 'rejected';
  submittedAt: string;
}

export interface InstitutionWorkspace {
  _id: string;
  name: string;
  slug: string;
  country: string;
  status: 'active' | 'suspended' | 'closed';
}

export interface InstitutionMembership {
  _id: string;
  institution: string | InstitutionWorkspace;
  role: 'grant_program_manager' | 'financial_reviewer' | 'committee_approver';
  status: 'active' | 'suspended';
  user?: { _id: string; name: string; email: string };
}

export interface WorkspaceInvitation {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  inviteToken?: string;
  emailDelivery?: {
    status: 'sent' | 'failed' | 'not_configured';
    provider: 'resend';
    messageId?: string;
    error?: string;
  };
}

export interface InstitutionFund {
  _id: string;
  name: string;
  code: string;
  currency: string;
  totalAmountMinor: number;
  allocatedBudgetMinor: number;
  status: 'active' | 'closed';
}

export interface InstitutionStartup {
  _id: string;
  name: string;
  legalName: string;
  slug: string;
  country: string;
}

export interface GrantProgramRecord {
  _id: string;
  fund: string | { _id: string; name: string; code: string; currency: string };
  code: string;
  name: string;
  description?: string;
  budgetMinor: number;
  allocatedAmountMinor: number;
  currency: string;
  status: 'draft' | 'open' | 'closed' | 'archived';
  applicationOpensAt?: string;
  applicationClosesAt?: string;
}

export interface GrantAwardRecord {
  _id: string;
  startup: string | { _id: string; name: string; slug: string };
  grantProgram?: string | { _id: string; name: string; code: string };
  awardedAmountMinor: number;
  scheduledAmountMinor: number;
  currency: string;
  status: string;
  startDate?: string;
  endDate?: string;
}

export interface InstitutionInvitationRecord {
  _id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
  invitedBy?: { name: string; email: string };
}

export interface ApiEnvelope<T> {
  [key: string]: T | Pagination | unknown;
}

export class WorkflowApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'WorkflowApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');

async function requestJson<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...init.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new WorkflowApiError('Could not reach the API. Check your connection and try again.');
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new WorkflowApiError(message, response.status);
  }
  return data as T;
}

function queryString(page: number, limit: number): string {
  return new URLSearchParams({ page: String(page), limit: String(limit) }).toString();
}

function workspacePath(workspaceId: string): string {
  return encodeURIComponent(workspaceId);
}

export function listMyInstitutionMemberships(
  token: string,
  page = 1,
  limit = 100
): Promise<{ memberships: InstitutionMembership[]; pagination: Pagination }> {
  return requestJson(`/api/institutions/mine?${queryString(page, limit)}`, token);
}

export function listInstitutionMembers(
  token: string,
  institutionId: string,
  page = 1,
  limit = 100
): Promise<{ members: InstitutionMembership[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/members?${queryString(page, limit)}`,
    token
  );
}

export function updateInstitutionMembership(
  token: string,
  institutionId: string,
  membershipId: string,
  input: { role?: InstitutionMembership['role']; status?: InstitutionMembership['status'] }
): Promise<{ membership: InstitutionMembership }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/members/${workspacePath(membershipId)}`,
    token,
    { method: 'PATCH', body: JSON.stringify(input) }
  );
}

export function listInstitutionInvitations(
  token: string,
  institutionId: string,
  page = 1,
  limit = 100
): Promise<{ invitations: InstitutionInvitationRecord[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/invitations?${queryString(page, limit)}`,
    token
  );
}

export function createInstitutionInvitation(
  token: string,
  institutionId: string,
  input: { email: string; role: InstitutionMembership['role'] }
): Promise<WorkspaceInvitation> {
  return requestJson(`/api/institutions/${workspacePath(institutionId)}/invitations`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function revokeInstitutionInvitation(
  token: string,
  institutionId: string,
  invitationId: string
): Promise<{ invitation: { id: string; status: string } }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/invitations/${workspacePath(invitationId)}`,
    token,
    { method: 'DELETE' }
  );
}

export function listStartupGrants(
  token: string,
  startupId: string,
  page = 1,
  limit = 50
): Promise<{ awards: StartupGrant[]; pagination: Pagination }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants?${queryString(page, limit)}`,
    token
  );
}

export function acceptGrantAward(
  token: string,
  startupId: string,
  awardId: string
): Promise<{ award: StartupGrant }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/accept`,
    token,
    { method: 'POST', body: JSON.stringify({}) }
  );
}

export function listStartupTranches(
  token: string,
  startupId: string,
  awardId: string
): Promise<{ tranches: TrancheRecord[] }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/tranches`,
    token
  );
}

export function listStartupSubmissions(
  token: string,
  startupId: string,
  awardId: string,
  page = 1,
  limit = 50
): Promise<{ submissions: TrancheSubmission[]; pagination: Pagination }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/submissions?${queryString(page, limit)}`,
    token
  );
}

export function submitTranchePackage(
  token: string,
  startupId: string,
  awardId: string,
  trancheId: string,
  input: { expenseIds: string[]; deliverableIds: string[] }
): Promise<{ submission: TrancheSubmission }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/tranches/${workspacePath(trancheId)}/submissions`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function listLedgerAccounts(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ accounts: LedgerAccount[]; pagination: Pagination }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/accounts?${queryString(page, limit)}`, token);
}

export function createLedgerAccount(
  token: string,
  startupId: string,
  input: { code: string; name: string; accountType: LedgerAccount['accountType'] }
): Promise<{ account: LedgerAccount }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/accounts`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listJournalEntries(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ entries: JournalEntry[]; pagination: Pagination }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/journal-entries?${queryString(page, limit)}`,
    token
  );
}

export function createJournalEntry(
  token: string,
  startupId: string,
  input: {
    entryDate: string;
    description: string;
    currency: string;
    grantAwardId?: string;
    lines: Array<{ accountId: string; debitMinor: number; creditMinor: number; memo?: string }>;
  }
): Promise<{ entry: JournalEntry }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/journal-entries`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function postJournalEntry(
  token: string,
  startupId: string,
  entryId: string
): Promise<{ entry: JournalEntry }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/journal-entries/${workspacePath(entryId)}/post`,
    token,
    { method: 'POST', body: JSON.stringify({}) }
  );
}

export function listExpenses(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ expenses: ExpenseRecord[]; pagination: Pagination }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/expenses?${queryString(page, limit)}`, token);
}

export function createExpense(
  token: string,
  startupId: string,
  input: {
    journalEntryId: string;
    grantAwardId?: string;
    expenseDate: string;
    amountMinor: number;
    currency: string;
    category: string;
    description: string;
    evidenceIds: string[];
  }
): Promise<{ expense: ExpenseRecord }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/expenses`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listStartupEvidence(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ evidence: EvidenceRecord[]; pagination: Pagination }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/evidence?${queryString(page, limit)}`, token);
}

export function uploadStartupEvidence(
  token: string,
  startupId: string,
  file: File,
  category: string,
  grantAwardId?: string
): Promise<{ evidence: EvidenceRecord }> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Content-Type': file.type,
    'x-file-name': file.name,
    'x-evidence-category': category,
  };
  if (grantAwardId) headers['x-grant-award-id'] = grantAwardId;
  return requestJson(`/api/startups/${workspacePath(startupId)}/evidence`, token, {
    method: 'POST',
    headers,
    body: file,
  });
}

export async function downloadStartupEvidence(
  token: string,
  startupId: string,
  evidenceId: string
): Promise<Blob> {
  const response = await fetch(
    `${API_BASE_URL}/api/startups/${workspacePath(startupId)}/evidence/${workspacePath(evidenceId)}/download`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data: unknown = await response.json();
      if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
        message = data.error;
      }
    } catch {
      // Keep the HTTP status message for non-JSON error responses.
    }
    throw new WorkflowApiError(message, response.status);
  }
  return response.blob();
}

export function listActivityLogs(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ activities: ActivityRecord[]; pagination: Pagination }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/activity-logs?${queryString(page, limit)}`, token);
}

export function createActivityLog(
  token: string,
  startupId: string,
  input: { title: string; details: string; activityDate: string; grantAwardId?: string }
): Promise<{ activity: ActivityRecord }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/activity-logs`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listDeliverables(
  token: string,
  startupId: string,
  awardId: string,
  trancheId: string
): Promise<{ deliverables: DeliverableRecord[] }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/tranches/${workspacePath(trancheId)}/deliverables`,
    token
  );
}

export function createDeliverable(
  token: string,
  startupId: string,
  awardId: string,
  trancheId: string,
  input: { title: string; description: string; evidenceIds: string[] }
): Promise<{ deliverable: DeliverableRecord }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/grants/${workspacePath(awardId)}/tranches/${workspacePath(trancheId)}/deliverables`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function listTeamTasks(
  token: string,
  startupId: string,
  page = 1,
  limit = 100
): Promise<{ tasks: TeamTask[]; pagination: Pagination }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/tasks?${queryString(page, limit)}`, token);
}

export function createTeamTask(
  token: string,
  startupId: string,
  input: { assignedTo: string; title: string; description?: string; dueDate?: string }
): Promise<{ task: TeamTask }> {
  return requestJson(`/api/startups/${workspacePath(startupId)}/tasks`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTeamTaskStatus(
  token: string,
  startupId: string,
  taskId: string,
  status: TeamTask['status']
): Promise<{ task: TeamTask }> {
  return requestJson(
    `/api/startups/${workspacePath(startupId)}/tasks/${workspacePath(taskId)}/status`,
    token,
    { method: 'PATCH', body: JSON.stringify({ status }) }
  );
}

export function listFunds(
  token: string,
  institutionId: string,
  page = 1,
  limit = 100
): Promise<{ funds: InstitutionFund[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/funds?${queryString(page, limit)}`,
    token
  );
}

export function listActiveInstitutionStartups(
  token: string,
  institutionId: string,
  search: string,
  page = 1,
  limit = 20
): Promise<{ startups: InstitutionStartup[]; pagination: Pagination }> {
  const query = new URLSearchParams({
    search,
    page: String(page),
    limit: String(limit),
  });
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/startups?${query}`,
    token
  );
}

export function createFund(
  token: string,
  institutionId: string,
  input: { name: string; code: string; currency: string; totalAmountMinor: number }
): Promise<{ fund: InstitutionFund }> {
  return requestJson(`/api/institutions/${workspacePath(institutionId)}/funds`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listGrantPrograms(
  token: string,
  institutionId: string,
  page = 1,
  limit = 100
): Promise<{ programs: GrantProgramRecord[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/programs?${queryString(page, limit)}`,
    token
  );
}

export function createGrantProgram(
  token: string,
  institutionId: string,
  input: {
    fundId: string;
    code: string;
    name: string;
    description?: string;
    budgetMinor: number;
    currency: string;
    applicationOpensAt?: string;
    applicationClosesAt?: string;
  }
): Promise<{ program: GrantProgramRecord }> {
  return requestJson(`/api/institutions/${workspacePath(institutionId)}/programs`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateGrantProgramStatus(
  token: string,
  institutionId: string,
  programId: string,
  status: GrantProgramRecord['status']
): Promise<{ program: GrantProgramRecord }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/programs/${workspacePath(programId)}/status`,
    token,
    { method: 'PATCH', body: JSON.stringify({ status }) }
  );
}

export function listGrantAwards(
  token: string,
  institutionId: string,
  programId: string,
  page = 1,
  limit = 100
): Promise<{ awards: GrantAwardRecord[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/programs/${workspacePath(programId)}/awards?${queryString(page, limit)}`,
    token
  );
}

export function createGrantAward(
  token: string,
  institutionId: string,
  programId: string,
  input: {
    startupId: string;
    awardedAmountMinor: number;
    currency: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<{ award: GrantAwardRecord }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/programs/${workspacePath(programId)}/awards`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function listAwardTranches(
  token: string,
  institutionId: string,
  awardId: string
): Promise<{ tranches: TrancheRecord[] }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/awards/${workspacePath(awardId)}/tranches`,
    token
  );
}

export function createAwardTranche(
  token: string,
  institutionId: string,
  awardId: string,
  input: { sequence: number; amountMinor: number; milestone: string; plannedDate?: string }
): Promise<{ tranche: TrancheRecord }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/awards/${workspacePath(awardId)}/tranches`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function listInstitutionReviewQueue(
  token: string,
  institutionId: string,
  page = 1,
  limit = 100
): Promise<{ submissions: TrancheSubmission[]; pagination: Pagination }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/reviews?${queryString(page, limit)}`,
    token
  );
}

export function reviewSubmission(
  token: string,
  institutionId: string,
  submissionId: string,
  input: {
    targetModel: 'TrancheSubmission' | 'Expense' | 'MilestoneDeliverable';
    targetId: string;
    decision: 'approved' | 'rejected' | 'changes_requested';
    comment?: string;
  }
): Promise<{ submission: TrancheSubmission }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/submissions/${workspacePath(submissionId)}/reviews`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function createDisbursementSignoff(
  token: string,
  institutionId: string,
  submissionId: string,
  input: { decision: 'approved' | 'rejected'; comment?: string }
): Promise<{ signoff: { _id: string; decision: string } }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/submissions/${workspacePath(submissionId)}/signoffs`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function reconcileDisbursement(
  token: string,
  institutionId: string,
  submissionId: string,
  input: { paymentReference: string; amountMinor: number; currency: string; paymentDate: string }
): Promise<{ disbursement: { _id: string; paymentReference: string; status: string } }> {
  return requestJson(
    `/api/institutions/${workspacePath(institutionId)}/submissions/${workspacePath(submissionId)}/disbursements`,
    token,
    { method: 'POST', body: JSON.stringify(input) }
  );
}
