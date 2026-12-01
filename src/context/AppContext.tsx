import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User, UserRole, Grant, Tranche, Milestone, Transaction, 
  DocumentEvidence, BudgetCategory, SubmissionPackage, NotificationItem,
  RejectionReasonCode, TrancheStatus, DiscussionThread, DiscussionTargetType,
  TeamMember, StaffRole, StaffWorkspace, EmailMessage, EmailCategory, EmailPreferences, EmailServerStatus, SLARulesConfig
} from '../types';
import { 
  DEMO_USERS, INITIAL_GRANTS, INITIAL_TRANCHES, INITIAL_MILESTONES, 
  INITIAL_BUDGET_CATEGORIES, INITIAL_DOCUMENTS, INITIAL_TRANSACTIONS, 
  INITIAL_SUBMISSIONS, INITIAL_NOTIFICATIONS, INITIAL_DISCUSSION_THREADS,
  INITIAL_TEAM_MEMBERS, INITIAL_SENT_EMAILS, INITIAL_EMAIL_PREFERENCES, INITIAL_SLA_RULES,
  STAFF_ROLE_META
} from '../data/mockData';
import {
  AuthApiError,
  AuthResponse,
  fetchAuthProfile,
  loginAccount,
  loginPlatformAdmin,
  registerAccount,
} from '../api/auth';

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

export interface InviteMemberPayload {
  email: string;
  name?: string;
  role: StaffRole;
  workspace: StaffWorkspace;
  note?: string;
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
  }) => Promise<User>;
  registerWithBackend: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<User>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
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
  activeGrant: Grant;
  setActiveGrant: (grant: Grant) => void;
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

  // Staff / Team Directory & Invitations
  teamMembers: TeamMember[];
  inviteTeamMember: (payload: InviteMemberPayload) => { member: TeamMember; email: EmailMessage };
  resendTeamInvite: (memberId: string) => EmailMessage | null;
  acceptTeamInvite: (emailOrCode: string) => TeamMember | null;
  updateTeamMemberRole: (memberId: string, role: StaffRole) => void;
  toggleTeamMemberStatus: (memberId: string) => void;
  removeTeamMember: (memberId: string) => void;

  // Email Outbox & Preferences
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

function readStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) ?? sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

function readStoredAdminFlag(): boolean {
  return (localStorage.getItem(ADMIN_SESSION_KEY) ?? sessionStorage.getItem(ADMIN_SESSION_KEY)) === 'true';
}

function mapBackendUser(auth: AuthResponse, isPlatformAdmin = false): User {
  return {
    id: auth.user.id,
    name: auth.user.name,
    email: auth.user.email,
    role: isPlatformAdmin ? 'PLATFORM_ADMIN' : 'STARTUP_FOUNDER',
    organizationId: '',
    organizationName: isPlatformAdmin ? 'Platform Governance' : 'My Workspace',
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem('grantstack_user');
    if (saved) {
      try {
        return JSON.parse(saved) as User;
      } catch {
        // Ignore malformed cached user
      }
    }
    return DEMO_USERS.startup;
  });

  const [accessToken, setAccessToken] = useState<string | null>(() => readStoredToken());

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

  const [grants, setGrants] = useState<Grant[]>(INITIAL_GRANTS);
  const [activeGrant, setActiveGrant] = useState<Grant>(INITIAL_GRANTS[0]);
  const [tranches, setTranches] = useState<Tranche[]>(INITIAL_TRANCHES);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [documents, setDocuments] = useState<DocumentEvidence[]>(INITIAL_DOCUMENTS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [budgetCategories, setBudgetCategories] = useState<BudgetCategory[]>(INITIAL_BUDGET_CATEGORIES);
  const [submissions, setSubmissions] = useState<SubmissionPackage[]>(INITIAL_SUBMISSIONS);
  const [discussionThreads, setDiscussionThreads] = useState<DiscussionThread[]>(INITIAL_DISCUSSION_THREADS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => {
    try {
      const saved = localStorage.getItem('grantstack_team');
      return saved ? JSON.parse(saved) : INITIAL_TEAM_MEMBERS;
    } catch {
      return INITIAL_TEAM_MEMBERS;
    }
  });

  const [sentEmails, setSentEmails] = useState<EmailMessage[]>(() => {
    try {
      const saved = localStorage.getItem('grantstack_emails');
      return saved ? JSON.parse(saved) : INITIAL_SENT_EMAILS;
    } catch {
      return INITIAL_SENT_EMAILS;
    }
  });

  const [emailPreferences, setEmailPreferences] = useState<EmailPreferences>(() => {
    try {
      const saved = localStorage.getItem('grantstack_email_prefs');
      return saved ? JSON.parse(saved) : INITIAL_EMAIL_PREFERENCES;
    } catch {
      return INITIAL_EMAIL_PREFERENCES;
    }
  });

  const [slaRules, setSlaRules] = useState<SLARulesConfig>(() => {
    try {
      const saved = localStorage.getItem('grantstack_sla_rules');
      return saved ? JSON.parse(saved) : INITIAL_SLA_RULES;
    } catch {
      return INITIAL_SLA_RULES;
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
    localStorage.setItem('grantstack_team', JSON.stringify(teamMembers));
  }, [teamMembers]);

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
    setCurrentUser(DEMO_USERS.startup);
  };

  const loginWithBackend: AppContextType['loginWithBackend'] = async ({
    email,
    password,
    isPlatformAdmin = false,
    rememberMe = true,
  }) => {
    const auth = isPlatformAdmin
      ? await loginPlatformAdmin({ email, password })
      : await loginAccount({ email, password });

    return persistAuthSession(auth, { isPlatformAdmin, rememberMe });
  };

  const registerWithBackend: AppContextType['registerWithBackend'] = async ({
    name,
    email,
    password,
  }) => {
    const auth = await registerAccount({ name, email, password });
    return persistAuthSession(auth, { isPlatformAdmin: false, rememberMe: true });
  };

  useEffect(() => {
    const token = readStoredToken();
    if (!token || readStoredAdminFlag()) return;

    let cancelled = false;
    fetchAuthProfile(token)
      .then(({ user }) => {
        if (cancelled) return;
        setCurrentUser((prev) => ({
          ...prev,
          id: user.id,
          name: user.name,
          email: user.email,
        }));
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

  const switchRole = (role: UserRole) => {
    if (role === 'STARTUP_FOUNDER') setCurrentUser(DEMO_USERS.startup);
    else if (role === 'INSTITUTION_OFFICER') setCurrentUser(DEMO_USERS.institution);
    else setCurrentUser(DEMO_USERS.admin);
  };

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
      if (data?.ok && data?.mode === 'GMAIL_SMTP') {
        setSentEmails(prev =>
          prev.map(em =>
            em.id === emailMsg.id
              ? {
                  ...em,
                  status: 'DELIVERED',
                  deliveryMode: 'GMAIL_SMTP',
                  deliveredTo: data.deliveredTo || em.to,
                  deliveryDetail: data.redirectedFromExample
                    ? `Delivered to Gmail (${data.deliveredTo}) via demo catch-all routing`
                    : `Delivered to Gmail (${data.deliveredTo || em.to})`,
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

  const inviteTeamMember = (payload: InviteMemberPayload): { member: TeamMember; email: EmailMessage } => {
    const meta = STAFF_ROLE_META[payload.role];
    const cleanEmail = payload.email.trim().toLowerCase();
    const derivedName = payload.name?.trim() || cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const inviteCode = `GRANT-2026-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const timestamp = nowUtcLabel();

    const newMember: TeamMember = {
      id: `tm-${Date.now()}`,
      name: derivedName,
      email: cleanEmail,
      role: payload.role,
      roleLabel: meta.label,
      workspace: payload.workspace || meta.workspace,
      status: 'INVITED',
      joined: 'Invited just now',
      permissions: meta.permissions,
      inviteCode,
      lastEmailedAt: timestamp,
    };

    setTeamMembers(prev => {
      const existingIdx = prev.findIndex(m => m.email.toLowerCase() === cleanEmail);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], role: payload.role, roleLabel: meta.label, permissions: meta.permissions, inviteCode, lastEmailedAt: timestamp };
        return copy;
      }
      return [newMember, ...prev];
    });

    const orgLabel = (payload.workspace || meta.workspace) === 'INSTITUTION' ? 'Riverbend Innovation Trust' : 'Tembo Agritech Ltd';
    const emailMsg = sendEmail({
      to: cleanEmail,
      toName: derivedName,
      subject: `Invitation to ${orgLabel} workspace on Grant Ledger (${meta.label})`,
      body: `Hello ${derivedName},\n\n${currentUser.name} invited you to join ${orgLabel} as ${meta.label} on Grant Ledger.\n\nInvitation Code: ${inviteCode}\nPermissions Scope: ${meta.permissions}${payload.note?.trim() ? `\n\nMessage from ${currentUser.name}:\n"${payload.note.trim()}"` : ''}\n\nClick the button below to accept your invitation and set your password.`,
      category: 'INVITATION',
      actionLink: `/auth/register?code=${encodeURIComponent(inviteCode)}&email=${encodeURIComponent(cleanEmail)}`,
      actionLabel: 'Accept Workspace Invitation',
    });

    addNotification({
      title: 'Team Invitation Sent',
      message: `Invitation email dispatched to ${derivedName} (${cleanEmail}) as ${meta.label}.`,
      type: 'COMMENT',
      actionUrl: '/startup/team',
    });

    return { member: newMember, email: emailMsg };
  };

  const resendTeamInvite = (memberId: string): EmailMessage | null => {
    const member = teamMembers.find(m => m.id === memberId);
    if (!member) return null;

    const code = member.inviteCode || `GRANT-2026-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const timestamp = nowUtcLabel();

    setTeamMembers(prev => prev.map(m => m.id === memberId ? { ...m, inviteCode: code, lastEmailedAt: timestamp } : m));

    const orgLabel = member.workspace === 'INSTITUTION' ? 'Riverbend Innovation Trust' : 'Tembo Agritech Ltd';
    return sendEmail({
      to: member.email,
      toName: member.name,
      subject: `Reminder: Your invitation to ${orgLabel} on Grant Ledger`,
      body: `Hello ${member.name},\n\nThis is a reminder that your workspace invitation to ${orgLabel} (${member.roleLabel}) is waiting.\n\nInvitation Code: ${code}\n\nOpen the registration link below to complete setup.`,
      category: 'INVITATION',
      actionLink: `/auth/register?code=${encodeURIComponent(code)}&email=${encodeURIComponent(member.email)}`,
      actionLabel: 'Complete Account Setup',
    });
  };

  const acceptTeamInvite = (emailOrCode: string): TeamMember | null => {
    const query = emailOrCode.trim().toLowerCase();
    let acceptedMember: TeamMember | null = null;
    const todayLabel = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    setTeamMembers(prev => prev.map(m => {
      if (m.email.toLowerCase() === query || (m.inviteCode && m.inviteCode.toLowerCase() === query) || m.id === emailOrCode) {
        acceptedMember = { ...m, status: 'ACTIVE', joined: todayLabel };
        return acceptedMember;
      }
      return m;
    }));

    if (acceptedMember) {
      const m = acceptedMember as TeamMember;
      sendEmail({
        to: m.email,
        toName: m.name,
        subject: `Welcome to Grant Ledger — Your ${m.roleLabel} access is active`,
        body: `Hello ${m.name},\n\nYour workspace account is now active with role ${m.roleLabel}.\nPermissions: ${m.permissions}`,
        category: 'SYSTEM',
        actionLink: m.workspace === 'INSTITUTION' ? '/institution/dashboard' : '/startup/dashboard',
        actionLabel: 'Open Workspace',
      });
    }
    return acceptedMember;
  };

  const updateTeamMemberRole = (memberId: string, role: StaffRole) => {
    const meta = STAFF_ROLE_META[role];
    setTeamMembers(prev => prev.map(m => m.id === memberId ? {
      ...m,
      role,
      roleLabel: meta.label,
      permissions: meta.permissions,
    } : m));
  };

  const toggleTeamMemberStatus = (memberId: string) => {
    setTeamMembers(prev => prev.map(m => {
      if (m.id !== memberId) return m;
      if (m.status === 'INVITED') {
        return { ...m, status: 'ACTIVE', joined: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) };
      }
      return { ...m, status: m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' };
    }));
  };

  const removeTeamMember = (memberId: string) => {
    setTeamMembers(prev => prev.filter(m => m.id !== memberId));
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
    setTranches(prev => prev.map(t => {
      if (t.id === trancheId) {
        return {
          ...t,
          status: 'DISBURSED_AND_RECONCILED',
          paymentReference: paymentRef,
          disbursedDate: transferDate,
          bankProofUrl: bankProofUrl || 'https://sample-proof.org/wire.pdf',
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
      logout,
      switchRole,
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
      inviteTeamMember,
      resendTeamInvite,
      acceptTeamInvite,
      updateTeamMemberRole,
      toggleTeamMemberStatus,
      removeTeamMember,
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
