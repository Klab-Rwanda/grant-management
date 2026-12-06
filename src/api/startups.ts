export type StartupInviteRole = 'finance_lead' | 'operations_lead';

export interface StartupWorkspace {
  id: string;
  name: string;
  slug: string;
}

export interface StartupMembership {
  _id: string;
  role: 'founder_ceo' | StartupInviteRole;
  status: 'active' | 'suspended';
  startup: string | null | {
    _id: string;
    name: string;
    slug: string;
  };
}

export interface CreateStartupPayload {
  name: string;
  legalName: string;
  slug: string;
  country?: string;
  registrationNumber?: string;
  sector?: string;
}

export interface StartupInvitation {
  id: string;
  email: string;
  role: StartupInviteRole;
  expiresAt: string;
  inviteToken?: string;
  emailDelivery?: {
    status: 'sent' | 'failed' | 'not_configured';
    provider: 'resend';
    messageId?: string;
    error?: string;
  };
}

export interface AcceptedWorkspaceInvitation {
  message: string;
  workspaceModel: 'Startup' | 'Institution';
  startupId?: string;
  startupName?: string;
  startupSlug?: string;
  institutionId?: string;
  role: string;
}

export class StartupApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'StartupApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');
const STARTUP_WORKSPACE_KEY_PREFIX = 'grantstack_startup_workspace_';

async function requestJson<T>(path: string, accessToken: string, body?: unknown): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new StartupApiError('Unable to reach the workspace server. Check your connection and try again.');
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
    throw new StartupApiError(message, response.status);
  }

  return data as T;
}

export function createStartupWorkspace(
  accessToken: string,
  payload: CreateStartupPayload
): Promise<{ startup: StartupWorkspace; membership: { role: string } }> {
  return requestJson('/api/startups', accessToken, payload);
}

export function listMyStartupMemberships(
  accessToken: string,
  page = 1,
  limit = 100
): Promise<{
  memberships: StartupMembership[];
  pagination: { page: number; limit: number; total: number };
}> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return requestJson(`/api/startups/mine?${query}`, accessToken);
}

export function createStartupInvitation(
  accessToken: string,
  startupId: string,
  payload: { email: string; role: StartupInviteRole }
): Promise<StartupInvitation> {
  return requestJson(
    `/api/startups/${encodeURIComponent(startupId)}/invitations`,
    accessToken,
    payload
  );
}

export function acceptWorkspaceInvitation(
  accessToken: string,
  inviteToken: string
): Promise<AcceptedWorkspaceInvitation> {
  return requestJson('/api/invitations/accept', accessToken, { inviteToken });
}

export function saveStartupWorkspace(userId: string, workspace: StartupWorkspace): void {
  localStorage.setItem(`${STARTUP_WORKSPACE_KEY_PREFIX}${userId}`, JSON.stringify(workspace));
}

export function getStartupWorkspace(userId: string): StartupWorkspace | null {
  const saved = localStorage.getItem(`${STARTUP_WORKSPACE_KEY_PREFIX}${userId}`);
  if (!saved) return null;

  try {
    const value: unknown = JSON.parse(saved);
    if (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      typeof value.id === 'string' &&
      'name' in value &&
      typeof value.name === 'string' &&
      'slug' in value &&
      typeof value.slug === 'string'
    ) {
      return { id: value.id, name: value.name, slug: value.slug };
    }
  } catch {
    return null;
  }

  return null;
}
