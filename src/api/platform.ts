export type InstitutionStatus = 'active' | 'suspended' | 'closed';

export interface PlatformInstitution {
  _id: string;
  name: string;
  slug: string;
  country: string;
  status: InstitutionStatus;
  createdAt: string;
}

export interface ProvisionedInstitution {
  id: string;
  name: string;
  slug: string;
  country?: string;
  status: InstitutionStatus;
}

export interface InstitutionManagerInvitation {
  id: string;
  email: string;
  role: 'grant_program_manager';
  expiresAt: string;
  inviteToken: string;
  emailDelivery?: {
    status: 'sent' | 'failed' | 'not_configured';
    provider: 'resend';
    messageId?: string;
    error?: string;
  };
}

export interface PlatformAuditEvent {
  _id: string;
  actor: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export interface PlatformHealth {
  status: 'healthy' | 'degraded';
  database: 'connected' | 'disconnected';
  uptimeSeconds: number;
  checkedAt: string;
}

export interface PlatformAnalytics {
  institutions: Record<string, number>;
  startups: Record<string, number>;
  grantPrograms: Record<string, number>;
  generatedAt: string;
}

export class PlatformApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'PlatformApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');

async function requestJson<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
  acceptedErrorStatuses: number[] = []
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
    throw new PlatformApiError('Unable to reach the platform server. Check your connection and try again.');
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok && !acceptedErrorStatuses.includes(response.status)) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new PlatformApiError(message, response.status);
  }

  return data as T;
}

export function getPlatformHealth(accessToken: string): Promise<PlatformHealth> {
  return requestJson('/api/platform/health', accessToken, {}, [503]);
}

export function listInstitutions(
  accessToken: string,
  page = 1,
  limit = 20
): Promise<{ institutions: PlatformInstitution[]; pagination: Pagination }> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return requestJson(`/api/platform/institutions?${query}`, accessToken);
}

export function provisionInstitution(
  accessToken: string,
  input: { name: string; slug: string; country: string }
): Promise<{ institution: ProvisionedInstitution }> {
  return requestJson('/api/platform/institutions', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function inviteInitialInstitutionManager(
  accessToken: string,
  institutionId: string,
  email: string
): Promise<InstitutionManagerInvitation> {
  return requestJson(
    `/api/platform/institutions/${encodeURIComponent(institutionId)}/invitations`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    }
  );
}

export function updateInstitutionStatus(
  accessToken: string,
  institutionId: string,
  status: InstitutionStatus
): Promise<{ institution: ProvisionedInstitution }> {
  return requestJson(
    `/api/platform/institutions/${encodeURIComponent(institutionId)}/status`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export function getPlatformAnalytics(accessToken: string): Promise<PlatformAnalytics> {
  return requestJson('/api/platform/analytics', accessToken);
}

export function listPlatformAuditEvents(
  accessToken: string,
  page = 1,
  limit = 20
): Promise<{ events: PlatformAuditEvent[]; pagination: Pagination }> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return requestJson(`/api/platform/audit-events?${query}`, accessToken);
}
