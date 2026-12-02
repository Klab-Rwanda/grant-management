import type { StaffRole, StaffWorkspace } from '../types';

export const STAFF_ROLE_META: Record<
  StaffRole,
  { label: string; permissions: string; workspace: StaffWorkspace }
> = {
  FOUNDER: {
    label: 'Founder & CEO',
    permissions: 'Full workspace administration, grant acceptance, wire sign-off',
    workspace: 'STARTUP',
  },
  FINANCE_LEAD: {
    label: 'Finance Lead',
    permissions: 'General ledger, journal postings, evidence vault, tranche submissions',
    workspace: 'STARTUP',
  },
  OPERATIONS: {
    label: 'Operations Lead',
    permissions: 'Milestone deliverables, field receipts capture, read-only ledger',
    workspace: 'STARTUP',
  },
  AUDITOR: {
    label: 'External Grant Auditor',
    permissions: 'Read-only access to double-entry ledger, evidence vault, and SHA hashes',
    workspace: 'STARTUP',
  },
  PROGRAM_MANAGER: {
    label: 'Program Manager',
    permissions: 'Program setup, SLA rules, disbursement reconciliation, escalations',
    workspace: 'INSTITUTION',
  },
  REVIEWER: {
    label: 'Financial Reviewer',
    permissions: 'Line-item verification, evidence audit, verification reports',
    workspace: 'INSTITUTION',
  },
  COMMITTEE_CHAIR: {
    label: 'Committee Chair',
    permissions: 'Investment committee sign-off, disbursement authorization',
    workspace: 'INSTITUTION',
  },
};
