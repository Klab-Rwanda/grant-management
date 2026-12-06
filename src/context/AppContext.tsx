import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User, Grant, Tranche, Milestone, Transaction,
  DocumentEvidence, BudgetCategory, SubmissionPackage, NotificationItem,
  RejectionReasonCode, TrancheStatus, DiscussionThread, DiscussionTargetType,
  TeamMember, EmailMessage, EmailCategory, EmailPreferences, EmailServerStatus, SLARulesConfig
} from '../types';
import {
  AuthApiError,
  AuthResponse,
  fetchAuthProfile,
  loginAccount,
  loginPlatformAdmin,
  registerAccount,
} from '../api/auth';
import {
  acceptWorkspaceInvitation,
  createStartupWorkspace,
  getStartupWorkspace,
  listMyStartupMemberships,
  saveStartupWorkspace,
} from '../api/startups';
import type { StartupMembership, StartupWorkspace } from '../api/startups';
import {
  listMyInstitutionMemberships,
} from '../api/workflows';
import type { InstitutionMembership } from '../api/workflows';

export type CurrencyCode = 'USD' | 'FRW';

export interface SendEmailPayload {
  to: string;
  toName?: string;
  from?: string;
  subject: string;
  body: string;
  category: EmailCategory;
  actionLink?: string;
  actionLabel?: string;
}

interface AppContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  accessToken: string | null;
  isAuthenticated: boolean;
  loginWithBackend: (input: {
    email: string;
    password: string;
    isPlatformAdmin?: boolean;
    rememberMe?: boolean;
    skipStartupWorkspaceProvisioning?: boolean;
  }) => Promise<User>;
  registerWithBackend: (input: {
    name: string;
    email: string;
    password: string;
    inviteToken?: string | null;
  }) => Promise<User>;
  acceptWorkspaceInvite: (inviteToken: string, userId?: string) => Promise<'STARTUP' | 'INSTITUTION'>;
  institutionMemberships: InstitutionMembership[];
  workspaceError: string | null;
  refreshInstitutionMemberships: () => Promise<void>;
  switchWorkspace: (type: 'STARTUP' | 'INSTITUTION', workspaceId: string) => void;
  logout: () => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  
  // Currency Management
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  toggleCurrency: () => void;
  fxRateUSDToFRW: number;
  formatMoney: (amountInUSD: number, options?: { showCode?: boolean; decimals?: number }) => string;
  
  // Grants & Tranches
  grants: Grant[];
  activeGrant: Grant | null;
  setActiveGrant: (grant: Grant | null) => void;
  tranches: Tranche[];
  addTranche: (tranche: Tranche) => void;
  updateTrancheStatus: (trancheId: string, status: TrancheStatus, comments?: string) => void;
  
  // Accounting & Ledger
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  editTransaction: (id: string, updated: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  
  // Documents & Evidence
  documents: DocumentEvidence[];
  addDocument: (doc: Omit<DocumentEvidence, 'id' | 'uploadDate'>) => void;
  deleteDocument: (id: string) => void;
  
  // Milestones
  milestones: Milestone[];
  updateMilestoneProgress: (id: string, percent: number) => void;
  
  // Budgets
  budgetCategories: BudgetCategory[];
  addBudgetCategory: (category: Omit<BudgetCategory, 'id' | 'actualSpent' | 'variance' | 'percentageUsed'>) => void;
  
  // Submissions & Review
  submissions: SubmissionPackage[];
  reviewLineItem: (submissionId: string, transactionId: string, status: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUESTED', reason?: RejectionReasonCode, comment?: string) => void;
  submitTranchePackage: (
    trancheId: string,
    transactionIds: string[],
    signedBy: string,
    signedAt: string,
    validationRef: string
  ) => void;
  reconcileDisbursement: (trancheId: string, paymentRef: string, transferDate: string, amount: number, exchangeRate: number, bankProofUrl: string) => void;

  // Discussion threads
  discussionThreads: DiscussionThread[];
  addDiscussionReply: (targetType: DiscussionTargetType, targetId: string, subject: string, body: string) => void;
  setDiscussionThreadResolved: (threadId: string, resolved: boolean) => void;

  // Notifications
  notifications: NotificationItem[];
  addNotification: (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;

  // Email Outbox & Preferences
  teamMembers: TeamMember[];
  sentEmails: EmailMessage[];
  sendEmail: (payload: SendEmailPayload) => EmailMessage;
  retryEmail: (emailId: string) => Promise<void>;
  emailPreferences: EmailPreferences;
  updateEmailPreferences: (prefs: EmailPreferences) => void;
  emailServerStatus: EmailServerStatus;
  refreshEmailServerStatus: () => Promise<EmailServerStatus>;

  // SLA Rules
  slaRules: SLARulesConfig;
  updateSLARules: (rules: SLARulesConfig) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'grantstack_access_token';
const ADMIN_SESSION_KEY = 'grantstack_is_platform_admin';
const WORKSPACE_SELECTION_PREFIX = 'grantstack_workspace_selection_';
const EMPTY_USER: User = {
  id: '',
  name: '',
  email: '',
  role: 'STARTUP_FOUNDER',
  organizationId: '',
  organizationName: '',
};
const DEFAULT_EMAIL_PREFERENCES: EmailPreferences = {
  trancheUpdates: false,
  slaEscalations: false,
  evidenceReminders: false,
  milestoneDeadlines: false,
  inviteNotifications: false,
  weeklyDigest: false,
};
const EMPTY_SLA_RULES: SLARulesConfig = {
  stages: [],
  changesReplyDays: 0,
  milestoneReminderDays: 0,
  offerResponseDays: 0,
  channels: { email: false, inApp: false, sms: false, whatsApp: false },
};

function readStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) ?? sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

function readStoredAdminFlag(): boolean {
  return (localStorage.getItem(ADMIN_SESSION_KEY) ?? sessionStorage.getItem(ADMIN_SESSION_KEY)) === 'true';
}

function readWorkspaceSelection(userId: string): { type: 'STARTUP' | 'INSTITUTION'; id: string } | null {
  try {
    const saved = localStorage.getItem(`${WORKSPACE_SELECTION_PREFIX}${userId}`);
    if (!saved) return null;
    const value: unknown = JSON.parse(saved);
    if (
      typeof value === 'object' &&
      value !== null &&
      'type' in value &&
      (value.type === 'STARTUP' || value.type === 'INSTITUTION') &&
      'id' in value &&
      typeof value.id === 'string'
    ) {
      return { type: value.type, id: value.id };
    }
  } catch {
    return null;
  }
  return null;
}

function saveWorkspaceSelection(userId: string, type: 'STARTUP' | 'INSTITUTION', id: string): void {
  localStorage.setItem(`${WORKSPACE_SELECTION_PREFIX}${userId}`, JSON.stringify({ type, id }));
}

function resolveUserWorkspace(
  user: User,
  memberships: InstitutionMembership[],
  startupMemberships: StartupMembership[] = []
): User {
  const savedSelection = readWorkspaceSelection(user.id);
  const cachedStartup = getStartupWorkspace(user.id);
  const selectedStartupMembership = savedSelection?.type === 'STARTUP'
    ? startupMemberships.find((membership) =>
        typeof membership.startup !== 'string' &&
        membership.startup !== null &&
        membership.startup._id === savedSelection.id
      )
    : undefined;
  const startupMembership = selectedStartupMembership ?? startupMemberships[0];
  const startupFromMembership = startupMembership &&
    typeof startupMembership.startup !== 'string' &&
    startupMembership.startup !== null
      ? {
          id: startupMembership.startup._id,
          name: startupMembership.startup.name,
          slug: startupMembership.startup.slug,
        }
      : null;
  const startup = startupFromMembership ?? cachedStartup;
  if (startupFromMembership) {
    saveStartupWorkspace(user.id, startupFromMembership);
  }
  const savedInstitution = savedSelection?.type === 'INSTITUTION'
    ? memberships.find((membership) => {
        const institution = membership.institution;
        return typeof institution !== 'string' && institution._id === savedSelection.id;
      })
    : undefined;
  if (savedInstitution && typeof savedInstitution.institution !== 'string') {
    return {
      ...user,
      role: 'INSTITUTION_OFFICER',
      workspaceType: 'INSTITUTION',
      workspaceRole: savedInstitution.role,
      organizationId: savedInstitution.institution._id,
      organizationName: savedInstitution.institution.name,
    };
  }
  if (savedSelection?.type === 'STARTUP' && startup?.id === savedSelection.id) {
    return {
      ...user,
      role: 'STARTUP_FOUNDER',
      workspaceType: 'STARTUP',
      workspaceRole: startupMembership?.role ?? 'founder_ceo',
      organizationId: startup.id,
      organizationName: startup.name,
    };
  }
  if (startup) {
    return {
      ...user,
      role: 'STARTUP_FOUNDER',
      workspaceType: 'STARTUP',
      workspaceRole: startupMembership?.role ?? 'founder_ceo',
      organizationId: startup.id,
      organizationName: startup.name,
    };
  }
  const firstInstitution = memberships.find(
    (membership) => typeof membership.institution !== 'string'
  );
  if (firstInstitution && typeof firstInstitution.institution !== 'string') {
    saveWorkspaceSelection(user.id, 'INSTITUTION', firstInstitution.institution._id);
    return {
      ...user,
      role: 'INSTITUTION_OFFICER',
      workspaceType: 'INSTITUTION',
      workspaceRole: firstInstitution.role,
      organizationId: firstInstitution.institution._id,
      organizationName: firstInstitution.institution.name,
    };
  }
  return { ...user, workspaceType: undefined, workspaceRole: undefined };
}

function mapBackendUser(auth: AuthResponse, isPlatformAdmin = false): User {
  const workspace = getStartupWorkspace(auth.user.id);
  return {
    id: auth.user.id,
    name: auth.user.name,
    email: auth.user.email,
    role: isPlatformAdmin ? 'PLATFORM_ADMIN' : 'STARTUP_FOUNDER',
    workspaceType: isPlatformAdmin ? 'PLATFORM' : workspace ? 'STARTUP' : undefined,
    workspaceRole: isPlatformAdmin ? 'ecosystem_admin' : workspace ? 'founder_ceo' : undefined,
    organizationId: isPlatformAdmin ? '' : workspace?.id ?? '',
    organizationName: isPlatformAdmin
      ? 'Platform Governance'
      : workspace?.name ?? 'My Workspace',
  };
}

async function createStartupWorkspaceForUser(user: User, accessToken: string): Promise<User> {
  const name = user.name.trim() || user.email.split('@')[0] || 'My Startup';
  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'startup';
  const slug = `${slugBase}-${user.id.slice(-8).toLowerCase()}`;
  const { startup } = await createStartupWorkspace(accessToken, {
    name,
    legalName: name,
    slug,
  });
  const workspace: StartupWorkspace = {
    id: startup.id,
    name: startup.name,
    slug: startup.slug,
  };
  saveStartupWorkspace(user.id, workspace);
  saveWorkspaceSelection(user.id, 'STARTUP', workspace.id);
  return {
    ...user,
    role: 'STARTUP_FOUNDER',
    workspaceType: 'STARTUP',
    workspaceRole: 'founder_ceo',
    organizationId: workspace.id,
    organizationName: workspace.name,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => {
    if (!readStoredToken()) return EMPTY_USER;

    const saved = localStorage.getItem('grantstack_user');
    if (saved) {
      try {
        return JSON.parse(saved) as User;
      } catch {
        // Ignore malformed cached user
      }
    }
    return EMPTY_USER;
  });

  const [accessToken, setAccessToken] = useState<string | null>(() => readStoredToken());
  const [institutionMemberships, setInstitutionMemberships] = useState<InstitutionMembership[]>([]);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('grantstack_theme') === 'dark';
  });

  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem('grantstack_currency');
    return saved === 'FRW' ? 'FRW' : 'USD';
  });

  // Current market exchange rate: 1 USD ≈ 1,420 FRW
  const fxRateUSDToFRW = 1420;

  const setCurrency = (curr: CurrencyCode) => {
    setCurrencyState(curr);
    localStorage.setItem('grantstack_currency', curr);
  };

  const toggleCurrency = () => {
    setCurrencyState(prev => {
      const next = prev === 'USD' ? 'FRW' : 'USD';
      localStorage.setItem('grantstack_currency', next);
      return next;
    });
  };

  const formatMoney = (amountInUSD: number, options?: { showCode?: boolean; decimals?: number }) => {
    if (isNaN(amountInUSD)) return '0';
    const isFRW = currency === 'FRW';
    const converted = isFRW ? amountInUSD * fxRateUSDToFRW : amountInUSD;
    const dec = options?.decimals !== undefined ? options.decimals : (isFRW ? 0 : 2);
    
    const formattedNum = converted.toLocaleString(undefined, {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });

    if (options?.showCode) {
      return isFRW ? `${formattedNum} FRW` : `$${formattedNum} USD`;
    }
    return isFRW ? `${formattedNum} FRW` : `$${formattedNum}`;
  };

  const [grants, setGrants] = useState<Grant[]>([]);
  const [activeGrant, setActiveGrant] = useState<Grant | null>(null);
  const [tranches, setTranches] = useState<Tranche[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [documents, setDocuments] = useState<DocumentEvidence[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [budgetCategories, setBudgetCategories] = useState<BudgetCategory[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionPackage[]>([]);
  const [discussionThreads, setDiscussionThreads] = useState<DiscussionThread[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const teamMembers: TeamMember[] = [];
  const [sentEmails, setSentEmails] = useState<EmailMessage[]>([]);

  const [emailPreferences, setEmailPreferences] = useState<EmailPreferences>(() => {
    try {
      const saved = localStorage.getItem('grantstack_email_prefs');
      return saved ? JSON.parse(saved) : DEFAULT_EMAIL_PREFERENCES;
    } catch {
      return DEFAULT_EMAIL_PREFERENCES;
    }
  });

  const [slaRules, setSlaRules] = useState<SLARulesConfig>(() => {
    try {
      const saved = localStorage.getItem('grantstack_sla_rules');
      return saved ? JSON.parse(saved) : EMPTY_SLA_RULES;
    } catch {
      return EMPTY_SLA_RULES;
    }
  });

  const [emailServerStatus, setEmailServerStatus] = useState<EmailServerStatus>({
    serverUp: false,
    configured: false,
    gmailUser: null,
    catchAllTo: null,
  });

  const refreshEmailServerStatus = async (): Promise<EmailServerStatus> => {
    try {
      const res = await fetch('/api/email/status');
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Email status check unavailable');
      }
      const data = (await res.json()) as EmailServerStatus;
      setEmailServerStatus(data);
      return data;
    } catch {
      const offline: EmailServerStatus = {
        serverUp: false,
        configured: false,
        gmailUser: null,
        catchAllTo: null,
      };
      setEmailServerStatus(offline);
      return offline;
    }
  };

  useEffect(() => {
    void refreshEmailServerStatus();
  }, []);

  useEffect(() => {
    localStorage.removeItem('grantstack_team');
  }, []);

  useEffect(() => {
    localStorage.setItem('grantstack_emails', JSON.stringify(sentEmails));
  }, [sentEmails]);

  useEffect(() => {
    localStorage.setItem('grantstack_email_prefs', JSON.stringify(emailPreferences));
  }, [emailPreferences]);

  useEffect(() => {
    localStorage.setItem('grantstack_sla_rules', JSON.stringify(slaRules));
  }, [slaRules]);

  useEffect(() => {
    localStorage.setItem('grantstack_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('grantstack_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('grantstack_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  const persistAuthSession = (
    auth: AuthResponse,
    options: { isPlatformAdmin?: boolean; rememberMe?: boolean } = {}
  ): User => {
    const isPlatformAdmin = Boolean(options.isPlatformAdmin);
    const rememberMe = options.rememberMe ?? true;
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;

    otherStorage.removeItem(TOKEN_STORAGE_KEY);
    otherStorage.removeItem(ADMIN_SESSION_KEY);
    storage.setItem(TOKEN_STORAGE_KEY, auth.accessToken);
    storage.setItem(ADMIN_SESSION_KEY, String(isPlatformAdmin));

    const mappedUser = mapBackendUser(auth, isPlatformAdmin);
    setAccessToken(auth.accessToken);
    setCurrentUser(mappedUser);
    return mappedUser;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    localStorage.removeItem('grantstack_user');
    setAccessToken(null);
    setCurrentUser(EMPTY_USER);
    setInstitutionMemberships([]);
    setWorkspaceError(null);
  };

  const refreshInstitutionMemberships: AppContextType['refreshInstitutionMemberships'] = async () => {
    if (!accessToken || readStoredAdminFlag()) {
      setInstitutionMemberships([]);
      return;
    }
    try {
      const [institutionResult, startupResult] = await Promise.all([
        listMyInstitutionMemberships(accessToken),
        listMyStartupMemberships(accessToken),
      ]);
      setInstitutionMemberships(institutionResult.memberships);
      setWorkspaceError(null);
      setCurrentUser((user) =>
        resolveUserWorkspace(user, institutionResult.memberships, startupResult.memberships)
      );
    } catch (error) {
      setWorkspaceError(
        error instanceof Error ? error.message : 'Could not load workspace memberships.'
      );
      throw error;
    }
  };

  const switchWorkspace: AppContextType['switchWorkspace'] = (type, workspaceId) => {
    if (type === 'STARTUP') {
      const startup = getStartupWorkspace(currentUser.id);
      if (!startup || startup.id !== workspaceId) return;
      saveWorkspaceSelection(currentUser.id, 'STARTUP', startup.id);
      setCurrentUser({
        ...currentUser,
        role: 'STARTUP_FOUNDER',
        workspaceType: 'STARTUP',
        workspaceRole: 'founder_ceo',
        organizationId: startup.id,
        organizationName: startup.name,
      });
      return;
    }
    const membership = institutionMemberships.find((item) =>
      typeof item.institution !== 'string' && item.institution._id === workspaceId
    );
    if (!membership || typeof membership.institution === 'string') return;
    saveWorkspaceSelection(currentUser.id, 'INSTITUTION', membership.institution._id);
    setCurrentUser({
      ...currentUser,
      role: 'INSTITUTION_OFFICER',
      workspaceType: 'INSTITUTION',
      workspaceRole: membership.role,
      organizationId: membership.institution._id,
      organizationName: membership.institution.name,
    });
  };

  const loginWithBackend: AppContextType['loginWithBackend'] = async ({
    email,
    password,
    isPlatformAdmin = false,
    rememberMe = true,
    skipStartupWorkspaceProvisioning = false,
  }) => {
    const auth = isPlatformAdmin
      ? await loginPlatformAdmin({ email, password })
      : await loginAccount({ email, password });

    const user = persistAuthSession(auth, { isPlatformAdmin, rememberMe });
    if (!isPlatformAdmin) {
      try {
        const [institutionResult, startupResult] = await Promise.all([
          listMyInstitutionMemberships(auth.accessToken),
          listMyStartupMemberships(auth.accessToken),
        ]);
        setInstitutionMemberships(institutionResult.memberships);
        setWorkspaceError(null);
        const resolvedUser = resolveUserWorkspace(
          user,
          institutionResult.memberships,
          startupResult.memberships
        );
        if (!resolvedUser.organizationId && !skipStartupWorkspaceProvisioning) {
          const workspaceUser = await createStartupWorkspaceForUser(
            resolvedUser,
            auth.accessToken
          );
          setCurrentUser(workspaceUser);
          return workspaceUser;
        }
        setCurrentUser(resolvedUser);
        return resolvedUser;
      } catch (error) {
        setWorkspaceError(
          error instanceof Error ? error.message : 'Could not load workspace memberships.'
        );
        throw error;
      }
    }
    return user;
  };

  const registerWithBackend: AppContextType['registerWithBackend'] = async ({
    name,
    email,
    password,
    inviteToken,
  }) => {
    const auth = await registerAccount({ name, email, password });
    const user = persistAuthSession(auth, { isPlatformAdmin: false, rememberMe: true });
    if (inviteToken) return user;

    const workspaceUser = await createStartupWorkspaceForUser(user, auth.accessToken);
    setCurrentUser(workspaceUser);
    return workspaceUser;
  };

  const acceptWorkspaceInvite: AppContextType['acceptWorkspaceInvite'] = async (inviteToken, userId) => {
    const token = readStoredToken();
    if (!token) {
      throw new AuthApiError('Sign in before accepting a workspace invitation.', 401);
    }

    const accepted = await acceptWorkspaceInvitation(token, inviteToken);
    const acceptedUserId = userId ?? currentUser.id;
    if (accepted.workspaceModel === 'Startup' && accepted.startupId) {
      const workspace: StartupWorkspace = {
        id: accepted.startupId,
        name: accepted.startupName ?? 'Startup workspace',
        slug: accepted.startupSlug ?? '',
      };
      saveStartupWorkspace(acceptedUserId, workspace);
      saveWorkspaceSelection(acceptedUserId, 'STARTUP', workspace.id);
      setCurrentUser((user) => ({
        ...user,
        role: 'STARTUP_FOUNDER',
        workspaceType: 'STARTUP',
        workspaceRole: accepted.role,
        organizationId: workspace.id,
        organizationName: workspace.name,
      }));
      return 'STARTUP';
    }
    if (accepted.workspaceModel === 'Institution' && accepted.institutionId) {
      const institutionMemberships = await listMyInstitutionMemberships(token);
      setInstitutionMemberships(institutionMemberships.memberships);
      const membership = institutionMemberships.memberships.find((item) =>
        typeof item.institution !== 'string' &&
        item.institution._id === accepted.institutionId
      );
      const institution = membership && typeof membership.institution !== 'string'
        ? membership.institution
        : null;
      saveWorkspaceSelection(acceptedUserId, 'INSTITUTION', accepted.institutionId);
      setCurrentUser((user) => ({
        ...user,
        role: 'INSTITUTION_OFFICER',
        workspaceType: 'INSTITUTION',
        workspaceRole: accepted.role,
        organizationId: accepted.institutionId!,
        organizationName: institution?.name ?? 'Institution workspace',
      }));
      return 'INSTITUTION';
    }
    throw new AuthApiError('The invitation response did not identify a workspace.', 500);
  };

  useEffect(() => {
    const token = readStoredToken();
    if (!token || readStoredAdminFlag()) return;

    let cancelled = false;
    fetchAuthProfile(token)
      .then(async ({ user }) => {
        if (cancelled) return;
        const backendUser = mapBackendUser(
          { user, accessToken: token },
          readStoredAdminFlag()
        );
        try {
          const [institutionResult, startupResult] = await Promise.all([
            listMyInstitutionMemberships(token),
            listMyStartupMemberships(token),
          ]);
          if (cancelled) return;
          setInstitutionMemberships(institutionResult.memberships);
          setWorkspaceError(null);
          const resolvedUser = resolveUserWorkspace(
            backendUser,
            institutionResult.memberships,
            startupResult.memberships
          );
          const openingInvitation = new URLSearchParams(window.location.search).has('inviteToken');
          if (!resolvedUser.organizationId && !openingInvitation) {
            const workspaceUser = await createStartupWorkspaceForUser(resolvedUser, token);
            if (cancelled) return;
            setCurrentUser(workspaceUser);
          } else {
            setCurrentUser(resolvedUser);
          }
        } catch (error) {
          if (cancelled) return;
          setWorkspaceError(
            error instanceof Error ? error.message : 'Could not load workspace memberships.'
          );
          setCurrentUser(backendUser);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof AuthApiError && error.status === 401) {
          logout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const addTranche = (newTranche: Tranche) => {
    setTranches(prev => [...prev, newTranche]);
  };

  const updateTrancheStatus = (trancheId: string, status: TrancheStatus, comments?: string) => {
    setTranches(prev => prev.map(t => t.id === trancheId ? { ...t, status, reviewerComments: comments || t.reviewerComments } : t));
  };

  const addTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}`
    };
    setTransactions(prev => [newTx, ...prev]);

    // Update corresponding budget category actual spent
    if (tx.category && tx.debit > 0) {
      setBudgetCategories(prev => prev.map(cat => {
        if (cat.name.toLowerCase() === tx.category.toLowerCase()) {
          const newSpent = cat.actualSpent + tx.debit;
          return {
            ...cat,
            actualSpent: newSpent,
            variance: cat.allocated - newSpent,
            percentageUsed: Math.min(100, Number(((newSpent / cat.allocated) * 100).toFixed(1)))
          };
        }
        return cat;
      }));
    }
  };

  const editTransaction = (id: string, updated: Partial<Transaction>) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const addDocument = (doc: Omit<DocumentEvidence, 'id' | 'uploadDate'>) => {
    // Check for duplicate warning if merchant + amount matches
    const isDup = documents.some(d => d.merchantName.toLowerCase() === doc.merchantName.toLowerCase() && Math.abs(d.amount - doc.amount) < 0.01);
    const newDoc: DocumentEvidence = {
      ...doc,
      id: `doc-${Date.now()}`,
      uploadDate: new Date().toISOString().split('T')[0],
      isDuplicateWarning: isDup,
      verificationStatus: isDup ? 'FLAGGED_DUPLICATE' : 'VERIFIED'
    };
    setDocuments(prev => [newDoc, ...prev]);
  };

  const deleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const updateMilestoneProgress = (id: string, percent: number) => {
    setMilestones(prev => prev.map(m => {
      if (m.id === id) {
        return {
          ...m,
          completionPercentage: percent,
          status: percent >= 100 ? 'COMPLETED' : percent > 0 ? 'IN_PROGRESS' : 'NOT_STARTED'
        };
      }
      return m;
    }));
  };

  const addBudgetCategory = (category: Omit<BudgetCategory, 'id' | 'actualSpent' | 'variance' | 'percentageUsed'>) => {
    const newCat: BudgetCategory = {
      ...category,
      id: `bcat-${Date.now()}`,
      actualSpent: 0,
      variance: category.allocated,
      percentageUsed: 0
    };
    setBudgetCategories(prev => [...prev, newCat]);
  };

  const reviewLineItem = (
    submissionId: string, 
    transactionId: string, 
    status: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUESTED', 
    reason?: RejectionReasonCode, 
    comment?: string
  ) => {
    setSubmissions(prev => prev.map(sub => {
      if (sub.id !== submissionId) return sub;
      const updatedItems = sub.items.map(item => {
        if (item.transactionId === transactionId) {
          return {
            ...item,
            status,
            rejectionReason: reason,
            reviewerComment: comment
          };
        }
        return item;
      });
      const approvedCount = updatedItems.filter(i => i.status === 'APPROVED').length;
      const rejectedCount = updatedItems.filter(i => i.status === 'REJECTED' || i.status === 'CORRECTION_REQUESTED').length;
      const reviewedCount = approvedCount + rejectedCount;

      return {
        ...sub,
        items: updatedItems,
        reviewedItemsCount: reviewedCount,
        approvedItemsCount: approvedCount,
        rejectedItemsCount: rejectedCount,
        status: reviewedCount === sub.items.length ? (rejectedCount > 0 ? 'CHANGES_REQUESTED' : 'APPROVED_FOR_DISBURSEMENT') : 'PENDING_REVIEW'
      };
    }));

    // Update in transaction ledger too
    setTransactions(prev => prev.map(tx => {
      if (tx.id === transactionId) {
        return {
          ...tx,
          submissionStatus: status === 'APPROVED' ? 'APPROVED' : status === 'REJECTED' ? 'REJECTED' : 'CORRECTION_NEEDED',
          reviewReason: reason,
          reviewComment: comment
        };
      }
      return tx;
    }));
  };

  const nowUtcLabel = () => {
    const iso = new Date().toISOString();
    return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
  };

  const addNotification = (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const item: NotificationItem = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: 'Just now',
      read: false,
    };
    setNotifications(prev => [item, ...prev]);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const dispatchToEmailServer = async (emailMsg: EmailMessage) => {
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailMsg.to,
          toName: emailMsg.toName,
          subject: emailMsg.subject,
          body: emailMsg.body,
          category: emailMsg.category,
          actionLink: emailMsg.actionLink,
          actionLabel: emailMsg.actionLabel,
          appOrigin: typeof window !== 'undefined' ? window.location.origin : '',
        }),
      });
      const data = await res.json();
      if (data?.ok && (data?.mode === 'RESEND' || data?.mode === 'GMAIL_SMTP')) {
        setSentEmails(prev =>
          prev.map(em =>
            em.id === emailMsg.id
              ? {
                  ...em,
                  status: 'DELIVERED',
                  deliveryMode: data.mode,
                  deliveredTo: data.deliveredTo || em.to,
                  deliveryDetail: data.redirectedFromExample
                    ? `Delivered via ${data.mode === 'RESEND' ? 'Resend' : 'Gmail'} (${data.deliveredTo}) via demo catch-all routing`
                    : `Delivered via ${data.mode === 'RESEND' ? 'Resend' : 'Gmail'} (${data.deliveredTo || em.to})`,
                }
              : em
          )
        );
      } else {
        setSentEmails(prev =>
          prev.map(em =>
            em.id === emailMsg.id
              ? {
                  ...em,
                  status: data?.mode === 'FAILED' ? 'QUEUED' : 'DELIVERED',
                  deliveryMode: data?.mode === 'FAILED' ? 'FAILED' : 'OUTBOX_ONLY',
                  deliveryDetail: data?.reason || 'Saved in local outbox only. Configure Gmail SMTP to deliver.',
                }
              : em
          )
        );
      }
    } catch {
      setSentEmails(prev =>
        prev.map(em =>
          em.id === emailMsg.id
            ? {
                ...em,
                status: 'DELIVERED',
                deliveryMode: 'OUTBOX_ONLY',
                deliveryDetail: 'Local email server offline — saved in Email Outbox (use "Open in Gmail" or run npm run dev).',
              }
            : em
        )
      );
    }
  };

  const sendEmail = (payload: SendEmailPayload): EmailMessage => {
    const emailId = `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const emailMsg: EmailMessage = {
      id: emailId,
      to: payload.to.trim(),
      toName: payload.toName,
      from: payload.from || emailServerStatus.gmailUser || 'noreply@grantledger.app',
      subject: payload.subject.trim(),
      body: payload.body.trim(),
      category: payload.category,
      sentAt: nowUtcLabel(),
      status: 'QUEUED',
      deliveryMode: 'OUTBOX_ONLY',
      deliveryDetail: 'Dispatching via local Gmail SMTP relay...',
      actionLink: payload.actionLink,
      actionLabel: payload.actionLabel,
    };
    setSentEmails(prev => [emailMsg, ...prev]);
    void dispatchToEmailServer(emailMsg);
    return emailMsg;
  };

  const retryEmail = async (emailId: string) => {
    const target = sentEmails.find(e => e.id === emailId);
    if (!target) return;
    setSentEmails(prev =>
      prev.map(em =>
        em.id === emailId
          ? { ...em, status: 'QUEUED', deliveryDetail: 'Retrying Gmail SMTP delivery...' }
          : em
      )
    );
    await dispatchToEmailServer(target);
  };

  const updateEmailPreferences = (prefs: EmailPreferences) => {
    setEmailPreferences(prefs);
  };

  const updateSLARules = (rules: SLARulesConfig) => {
    setSlaRules(rules);
  };

  const submitTranchePackage = (
    trancheId: string,
    transactionIds: string[],
    signedBy: string,
    signedAt: string,
    validationRef: string
  ) => {
    if (!activeGrant) {
      throw new Error('Select an active grant before submitting a tranche package.');
    }

    const targetTransactions = transactions.filter(t => transactionIds.includes(t.id));
    const totalClaimed = targetTransactions.reduce((acc, curr) => acc + (curr.debit || 0), 0);

    const newSub: SubmissionPackage = {
      id: `sub-${Date.now()}`,
      grantId: activeGrant.id,
      trancheId,
      startupName: currentUser.organizationName,
      submissionDate: new Date().toISOString().split('T')[0],
      totalClaimed,
      itemsCount: targetTransactions.length,
      status: 'PENDING_REVIEW',
      signedBy,
      signedAt,
      signatureTitle: 'Authorized founder sign-off',
      validationRef,
      reviewedItemsCount: 0,
      approvedItemsCount: 0,
      rejectedItemsCount: 0,
      items: targetTransactions.map(tx => ({
        transactionId: tx.id,
        description: tx.description,
        amount: tx.debit,
        category: tx.category,
        date: tx.date,
        evidenceId: tx.receiptId,
        merchantName: tx.merchantName,
        status: 'PENDING'
      }))
    };

    setSubmissions(prev => [newSub, ...prev]);
    updateTrancheStatus(trancheId, 'SUBMITTED', 'Submitted for institutional review.');
    
    // Mark items as SUBMITTED in ledger
    setTransactions(prev => prev.map(tx => transactionIds.includes(tx.id)
      ? { ...tx, submissionStatus: 'SUBMITTED', isLocked: true }
      : tx
    ));

    if (emailPreferences.trancheUpdates) {
      sendEmail({
        to: 'david.o@riverbend-trust.org',
        toName: 'David O.',
        subject: `New tranche submission ready for review (${newSub.startupName})`,
        body: `Submission ${newSub.id} was signed by ${signedBy} (${targetTransactions.length} line items, ${formatMoney(totalClaimed, { showCode: true })}).\nValidation Ref: ${validationRef}`,
        category: 'SUBMISSION',
        actionLink: '/institution/reviews',
        actionLabel: 'Review Submission',
      });
    }

    addNotification({
      title: 'Tranche Package Submitted',
      message: `Signed by ${signedBy} (${targetTransactions.length} line items). Review notification emailed to Riverbend Innovation Trust.`,
      type: 'COMMENT',
      actionUrl: '/startup/tranches',
    });
  };

  const reconcileDisbursement = (
    trancheId: string, 
    paymentRef: string, 
    transferDate: string, 
    amount: number, 
    _exchangeRate: number, 
    bankProofUrl: string
  ) => {
    if (!activeGrant) {
      throw new Error('Select an active grant before reconciling a disbursement.');
    }

    setTranches(prev => prev.map(t => {
      if (t.id === trancheId) {
        return {
          ...t,
          status: 'DISBURSED_AND_RECONCILED',
          paymentReference: paymentRef,
          disbursedDate: transferDate,
          bankProofUrl,
          reviewerComments: `Disbursement reconciled externally. Reference #${paymentRef}`
        };
      }
      return t;
    }));

    // Add income ledger transaction for the startup
    addTransaction({
      date: transferDate,
      description: `Grant Tranche Inflow - Ref #${paymentRef}`,
      category: 'Grant Inflow',
      account: 'Operating Bank Account (SVB)',
      debit: 0,
      credit: amount,
      grantId: activeGrant.id,
      trancheId
    });

    // Update grant totals
    setGrants(prev => prev.map(g => {
      if (g.id === activeGrant.id) {
        const newReceived = g.totalReceived + amount;
        return {
          ...g,
          totalReceived: newReceived,
          remainingAmount: g.totalAwarded - newReceived
        };
      }
      return g;
    }));

    sendEmail({
      to: 'amani@tembo-agritech.example',
      toName: 'Amani Ndegwa',
      subject: `Disbursement reconciled · Ref ${paymentRef}`,
      body: `Good news! An off-platform disbursement of ${formatMoney(amount, { showCode: true })} (Wire Ref: ${paymentRef}, Date: ${transferDate}) has been reconciled and posted to your grant ledger.`,
      category: 'DISBURSEMENT',
      actionLink: '/startup/tranches',
      actionLabel: 'View Tranche Workspace',
    });

    addNotification({
      title: 'Disbursement Reconciled',
      message: `${formatMoney(amount, { showCode: true })} confirmed with reference ${paymentRef}. Email receipt sent to startup.`,
      type: 'TRANCHE_UNLOCKED',
      actionUrl: '/startup/tranches',
    });
  };

  const addDiscussionReply = (
    targetType: DiscussionTargetType,
    targetId: string,
    subject: string,
    body: string
  ) => {
    const timestamp = new Date().toISOString();
    const reply = {
      id: `reply-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      body,
      createdAt: timestamp
    };

    setDiscussionThreads(prev => {
      const existingIndex = prev.findIndex(
        thread => thread.targetType === targetType && thread.targetId === targetId
      );

      if (existingIndex === -1) {
        return [...prev, {
          id: `thread-${Date.now()}`,
          targetType,
          targetId,
          subject,
          status: 'OPEN',
          createdAt: timestamp,
          updatedAt: timestamp,
          replies: [reply]
        }];
      }

      return prev.map((thread, index) => index === existingIndex
        ? {
            ...thread,
            subject,
            status: 'OPEN',
            updatedAt: timestamp,
            replies: [...thread.replies, reply]
          }
        : thread
      );
    });
  };

  const setDiscussionThreadResolved = (threadId: string, resolved: boolean) => {
    setDiscussionThreads(prev => prev.map(thread => thread.id === threadId
      ? { ...thread, status: resolved ? 'RESOLVED' : 'OPEN' }
      : thread
    ));
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      setCurrentUser,
      accessToken,
      isAuthenticated: Boolean(accessToken),
      loginWithBackend,
      registerWithBackend,
      acceptWorkspaceInvite,
      institutionMemberships,
      workspaceError,
      refreshInstitutionMemberships,
      switchWorkspace,
      logout,
      isDarkMode,
      toggleDarkMode,
      currency,
      setCurrency,
      toggleCurrency,
      fxRateUSDToFRW,
      formatMoney,
      grants,
      activeGrant,
      setActiveGrant,
      tranches,
      addTranche,
      updateTrancheStatus,
      transactions,
      addTransaction,
      editTransaction,
      deleteTransaction,
      documents,
      addDocument,
      deleteDocument,
      milestones,
      updateMilestoneProgress,
      budgetCategories,
      addBudgetCategory,
      submissions,
      reviewLineItem,
      submitTranchePackage,
      reconcileDisbursement,
      discussionThreads,
      addDiscussionReply,
      setDiscussionThreadResolved,
      notifications,
      addNotification,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      teamMembers,
      sentEmails,
      sendEmail,
      retryEmail,
      emailPreferences,
      updateEmailPreferences,
      emailServerStatus,
      refreshEmailServerStatus,
      slaRules,
      updateSLARules
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
