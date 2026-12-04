import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Building2, RefreshCw } from 'lucide-react';
import {
  getPlatformAnalytics,
  getPlatformHealth,
  inviteInitialInstitutionManager,
  listInstitutions,
  listPlatformAuditEvents,
  PlatformApiError,
  provisionInstitution,
  updateInstitutionStatus,
} from '../../api/platform';
import type {
  InstitutionStatus,
  PlatformAnalytics,
  PlatformAuditEvent,
  PlatformHealth,
  PlatformInstitution,
  Pagination,
} from '../../api/platform';
import { useApp } from '../../context/AppContext';

type AdminTab = 'tenants' | 'health' | 'audit' | 'schema';

const PAGE_SIZE = 20;

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof PlatformApiError ? error.message : fallback;
}

function totalCounts(counts: Record<string, number> | undefined): number {
  return Object.values(counts ?? {}).reduce((total, count) => total + count, 0);
}

export const AdminDashboard: React.FC<{ activeTab?: AdminTab }> = ({ activeTab = 'tenants' }) => {
  if (activeTab === 'health') return <PlatformHealthPage />;
  if (activeTab === 'audit') return <PlatformAuditPage />;
  if (activeTab === 'schema') {
    return (
      <PageFrame title="Schema and templates">
        <p className="text-sm text-[#5A6275]">
          The platform API does not currently provide schema or template management.
        </p>
      </PageFrame>
    );
  }
  return <InstitutionDirectoryPage />;
};

const InstitutionDirectoryPage: React.FC = () => {
  const { accessToken, logout } = useApp();
  const navigate = useNavigate();
  const [institutions, setInstitutions] = useState<PlatformInstitution[]>([]);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [provisionWarning, setProvisionWarning] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [busyInstitutionId, setBusyInstitutionId] = useState<string | null>(null);
  const [statusDrafts, setStatusDrafts] = useState<Record<string, InstitutionStatus>>({});
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [country, setCountry] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerInvite, setManagerInvite] = useState<{
    email: string;
    inviteToken: string;
  } | null>(null);
  const [failedInviteTarget, setFailedInviteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [retryManagerEmail, setRetryManagerEmail] = useState('');
  const [isRetryingInvite, setIsRetryingInvite] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);

  const handleSessionError = (requestError: unknown): boolean => {
    if (requestError instanceof PlatformApiError && requestError.status === 401) {
      logout();
      navigate('/auth/login', { replace: true });
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    setIsLoading(true);
    setError(null);
    listInstitutions(accessToken, page, PAGE_SIZE)
      .then((result) => {
        if (!active) return;
        setInstitutions(result.institutions);
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (active) {
          if (handleSessionError(requestError)) return;
          setError(getErrorMessage(requestError, 'Could not load institutions.'));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, page, refreshKey]);

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    setAnalytics(null);
    setAnalyticsError(null);
    getPlatformAnalytics(accessToken)
      .then((result) => {
        if (active) {
          setAnalytics(result);
          setAnalyticsError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          if (handleSessionError(requestError)) return;
          setAnalyticsError(getErrorMessage(requestError, 'Could not load platform analytics.'));
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  const filteredInstitutions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return institutions;
    return institutions.filter((institution) =>
      [institution.name, institution.slug, institution.country]
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [institutions, search]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  const handleProvision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accessToken) return;

    setError(null);
    setProvisionWarning(null);
    setNotice(null);
    setManagerInvite(null);
    setIsCreating(true);
    try {
      const { institution } = await provisionInstitution(accessToken, {
        name: name.trim(),
        slug: slug.trim(),
        country: country.trim(),
      });
      let invitationError: string | null = null;
      try {
        const invitation = await inviteInitialInstitutionManager(
          accessToken,
          institution.id,
          managerEmail.trim()
        );
        setManagerInvite({ email: invitation.email, inviteToken: invitation.inviteToken });
        setNotice(
          invitation.emailDelivery?.status === 'sent'
            ? `${institution.name} was provisioned and the invitation email was sent to ${invitation.email}.`
            : `${institution.name} was provisioned and the initial manager invitation was created, but the email could not be sent.`
        );
      } catch (requestError) {
        if (handleSessionError(requestError)) return;
        invitationError = getErrorMessage(requestError, 'The institution was created, but the manager invitation failed.');
        setFailedInviteTarget({ id: institution.id, name: institution.name });
        setRetryManagerEmail(managerEmail.trim());
        setNotice(`${institution.name} was provisioned.`);
      }
      setIsCreateOpen(false);
      setName('');
      setSlug('');
      setCountry('');
      setManagerEmail('');
      setSlugEdited(false);
      setPage(1);
      setRefreshKey((current) => current + 1);
      if (invitationError) setProvisionWarning(`Institution created, but manager invitation failed: ${invitationError}`);
    } catch (requestError) {
      if (handleSessionError(requestError)) return;
      setError(getErrorMessage(requestError, 'Could not provision the institution.'));
    } finally {
      setIsCreating(false);
    }
  };

  const retryManagerInvitation = async () => {
    if (!accessToken || !failedInviteTarget) return;
    setError(null);
    setProvisionWarning(null);
    setIsRetryingInvite(true);
    try {
      const invitation = await inviteInitialInstitutionManager(
        accessToken,
        failedInviteTarget.id,
        retryManagerEmail.trim()
      );
      setManagerInvite({ email: invitation.email, inviteToken: invitation.inviteToken });
      setFailedInviteTarget(null);
      setNotice(`Initial manager invitation created for ${failedInviteTarget.name}.`);
    } catch (requestError) {
      if (handleSessionError(requestError)) return;
      setProvisionWarning(getErrorMessage(requestError, 'Could not create the initial manager invitation.'));
    } finally {
      setIsRetryingInvite(false);
    }
  };

  const copyManagerInvite = async () => {
    if (!managerInvite) return;
    const link = new URL('/auth/register', window.location.origin);
    link.searchParams.set('inviteToken', managerInvite.inviteToken);
    link.searchParams.set('email', managerInvite.email);
    try {
      await navigator.clipboard.writeText(link.toString());
      setNotice('Initial manager invitation link copied.');
    } catch {
      setError('Could not copy the invitation link. Please copy it from the address field manually.');
    }
  };

  const handleStatusUpdate = async (institution: PlatformInstitution) => {
    if (!accessToken) return;
    const status = statusDrafts[institution._id] ?? institution.status;
    if (status === institution.status) return;

    setError(null);
    setNotice(null);
    setBusyInstitutionId(institution._id);
    try {
      await updateInstitutionStatus(accessToken, institution._id, status);
      setInstitutions((current) => current.map((item) =>
        item._id === institution._id ? { ...item, status } : item
      ));
      setNotice(`${institution.name} status updated to ${status}.`);
      setStatusDrafts((current) => {
        const next = { ...current };
        delete next[institution._id];
        return next;
      });
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      if (handleSessionError(requestError)) return;
      setError(getErrorMessage(requestError, 'Could not update the institution status.'));
    } finally {
      setBusyInstitutionId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(pagination.total / PAGE_SIZE));

  return (
    <PageFrame title="Institution directory">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <p className="max-w-2xl text-sm text-[#5A6275]">
          Provision institutions, invite an initial program manager, and manage platform status.
        </p>
        <button
          type="button"
          onClick={() => setIsCreateOpen((open) => !open)}
          className="rounded-md bg-[#0E6466] px-4 py-2 text-xs font-medium text-white hover:bg-[#0B4F51]"
        >
          {isCreateOpen ? 'Close form' : 'Provision institution'}
        </button>
      </div>

      {error && <ErrorBanner message={error} />}
      {provisionWarning && <ErrorBanner message={provisionWarning} />}
      {notice && <NoticeBanner message={notice} />}

      {isCreateOpen && (
        <form onSubmit={handleProvision} className="grid gap-3 rounded-lg border border-[#DDD8CC] bg-[#FAF9F5] p-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-[#16213A]">
            Institution name
            <input
              required
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 font-normal"
            />
          </label>
          <label className="text-xs font-medium text-[#16213A]">
            URL slug
            <input
              required
              pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*"
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
              className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 font-normal"
            />
          </label>
          <label className="text-xs font-medium text-[#16213A]">
            Country
            <input
              required
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 font-normal"
            />
          </label>
          <label className="text-xs font-medium text-[#16213A]">
            Initial manager email
            <input
              required
              type="email"
              value={managerEmail}
              onChange={(event) => setManagerEmail(event.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 font-normal"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-md bg-[#0E6466] px-4 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreating ? 'Provisioning...' : 'Create institution'}
            </button>
          </div>
        </form>
      )}
      {managerInvite && (
        <div className="flex flex-col gap-3 rounded-lg border border-[#C8E4D1] bg-[#E4F1E8] p-4 text-xs text-[#1D5E3A] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Invite created for {managerInvite.email}</p>
            <p className="mt-1">Copy and securely send the invitation link. It expires in seven days.</p>
          </div>
          <button
            type="button"
            onClick={() => void copyManagerInvite()}
            className="rounded-md border border-[#A9D0B8] bg-white px-3 py-2 font-medium text-[#1D5E3A]"
          >
            Copy invite link
          </button>
        </div>
      )}
      {failedInviteTarget && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void retryManagerInvitation();
          }}
          className="grid gap-3 rounded-lg border border-[#F3D5A6] bg-[#FBF0D9] p-4 sm:grid-cols-[1fr_auto] sm:items-end"
        >
          <div>
            <p className="mb-2 text-xs font-semibold text-[#7A4A00]">
              {failedInviteTarget.name} was created, but its initial manager was not invited.
            </p>
            <label className="text-xs font-medium text-[#16213A]">
              Manager email
              <input
                type="email"
                required
                value={retryManagerEmail}
                onChange={(event) => setRetryManagerEmail(event.target.value)}
                className="mt-1 w-full rounded-md border border-[#DDD8CC] bg-white px-3 py-2 font-normal"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={isRetryingInvite}
            className="rounded-md bg-[#0E6466] px-4 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRetryingInvite ? 'Retrying...' : 'Retry invitation'}
          </button>
        </form>
      )}

      {analyticsError && <ErrorBanner message={analyticsError} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Institutions" value={analytics ? totalCounts(analytics.institutions) : '—'} />
        <MetricCard label="Startups" value={analytics ? totalCounts(analytics.startups) : '—'} />
        <MetricCard label="Grant programs" value={analytics ? totalCounts(analytics.grantPrograms) : '—'} />
      </div>

      <section className="overflow-hidden rounded-lg border border-[#DDD8CC] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EEEAE2] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium text-[#16213A]">Institutions</h2>
            <p className="mt-1 text-[11px] text-[#5A6275]">
              Showing page {pagination.page} of {totalPages} · {pagination.total} total
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter this page"
            aria-label="Filter institutions on this page"
            className="rounded-md border border-[#DDD8CC] px-3 py-2 text-xs"
          />
        </div>

        {isLoading ? (
          <p className="p-6 text-sm text-[#5A6275]">Loading institutions...</p>
        ) : error ? (
          <p className="p-6 text-sm text-[#5A6275]">Institution results are unavailable.</p>
        ) : filteredInstitutions.length === 0 ? (
          <p className="p-6 text-sm text-[#5A6275]">
            {institutions.length === 0 ? 'No institutions have been provisioned.' : 'No institutions on this page match your filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-xs">
              <thead className="bg-[#F1EEE7] text-[#5A6275]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Institution</th>
                  <th className="px-4 py-3 font-semibold">Country</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Update status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEEAE2]">
                {filteredInstitutions.map((institution) => {
                  const selectedStatus = statusDrafts[institution._id] ?? institution.status;
                  return (
                    <tr key={institution._id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#16213A]">{institution.name}</div>
                        <div className="mt-1 font-mono text-[10px] text-[#5A6275]">{institution.slug}</div>
                      </td>
                      <td className="px-4 py-3 text-[#5A6275]">{institution.country}</td>
                      <td className="px-4 py-3 text-[#5A6275]">
                        {new Date(institution.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={institution.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedStatus}
                            onChange={(event) => {
                              const value = event.target.value;
                              if (value === 'active' || value === 'suspended' || value === 'closed') {
                                setStatusDrafts((current) => ({ ...current, [institution._id]: value }));
                              }
                            }}
                            aria-label={`Set status for ${institution.name}`}
                            className="rounded border border-[#DDD8CC] bg-white px-2 py-1"
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => void handleStatusUpdate(institution)}
                            disabled={selectedStatus === institution.status || busyInstitutionId === institution._id}
                            className="rounded bg-[#0E6466] px-2 py-1 text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {busyInstitutionId === institution._id ? 'Saving' : 'Save'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#EEEAE2] p-3">
          <button
            type="button"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="rounded border border-[#DDD8CC] px-3 py-1.5 text-xs disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-[11px] text-[#5A6275]">Page {page} / {totalPages}</span>
          <button
            type="button"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            className="rounded border border-[#DDD8CC] px-3 py-1.5 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </section>
    </PageFrame>
  );
};

const PlatformHealthPage: React.FC = () => {
  const { accessToken } = useApp();
  const [health, setHealth] = useState<PlatformHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    getPlatformHealth(accessToken)
      .then((result) => {
        if (active) setHealth(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError, 'Could not load platform health.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  return (
    <PageFrame title="Platform health">
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-[#5A6275]">Live service and database health reported by the platform API.</p>
        <button
          type="button"
          onClick={() => setRefreshKey((current) => current + 1)}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>
      {error && <ErrorBanner message={error} />}
      {isLoading ? (
        <p className="rounded-lg border border-[#DDD8CC] bg-white p-5 text-sm text-[#5A6275]">Checking platform health...</p>
      ) : health ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <MetricCard label="Service status" value={health.status} />
          <MetricCard label="Database" value={health.database} />
          <MetricCard label="Uptime" value={`${health.uptimeSeconds.toLocaleString()} sec`} />
          <MetricCard label="Last checked" value={new Date(health.checkedAt).toLocaleString()} />
        </div>
      ) : (
        <p className="rounded-lg border border-[#DDD8CC] bg-white p-5 text-sm text-[#5A6275]">
          Health status is unavailable.
        </p>
      )}
    </PageFrame>
  );
};

const PlatformAuditPage: React.FC = () => {
  const { accessToken } = useApp();
  const [events, setEvents] = useState<PlatformAuditEvent[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    listPlatformAuditEvents(accessToken, page, PAGE_SIZE)
      .then((result) => {
        if (!active) return;
        setEvents(result.events);
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError, 'Could not load platform audit events.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, page, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(pagination.total / PAGE_SIZE));

  return (
    <PageFrame title="Platform audit log">
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-[#5A6275]">Platform-scoped events returned by the audit API.</p>
        <button
          type="button"
          onClick={() => setRefreshKey((current) => current + 1)}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-md border border-[#DDD8CC] bg-white px-3 py-2 text-xs disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>
      {error && <ErrorBanner message={error} />}
      {isLoading ? (
        <p className="rounded-lg border border-[#DDD8CC] bg-white p-5 text-sm text-[#5A6275]">Loading audit events...</p>
      ) : events.length === 0 ? (
        <p className="rounded-lg border border-[#DDD8CC] bg-white p-5 text-sm text-[#5A6275]">
          No platform audit events are available.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#DDD8CC] bg-white">
          <table className="w-full min-w-[42rem] text-left text-xs">
            <thead className="bg-[#F1EEE7] text-[#5A6275]">
              <tr>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Actor ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEAE2]">
              {events.map((event) => (
                <tr key={event._id}>
                  <td className="px-4 py-3 text-[#5A6275]">{new Date(event.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-medium text-[#16213A]">{event.action}</td>
                  <td className="px-4 py-3 text-[#5A6275]">
                    {event.entityType}{event.entityId ? ` · ${event.entityId}` : ''}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-[#5A6275]">{event.actor ?? 'System'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={page <= 1 || isLoading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          className="rounded border border-[#DDD8CC] bg-white px-3 py-1.5 text-xs disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-[11px] text-[#5A6275]">
          Page {page} / {totalPages} · {pagination.total} events
        </span>
        <button
          type="button"
          disabled={page >= totalPages || isLoading}
          onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          className="rounded border border-[#DDD8CC] bg-white px-3 py-1.5 text-xs disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </PageFrame>
  );
};

const PageFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mx-auto max-w-6xl space-y-5">
    <header>
      <h1 className="text-3xl font-serif text-[#16213A]">{title}</h1>
    </header>
    {children}
  </div>
);

const MetricCard: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="rounded-lg border border-[#DDD8CC] bg-white p-4">
    <p className="flex items-center gap-2 text-xs text-[#5A6275]">
      {label === 'Service status' ? <Activity className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
      {label}
    </p>
    <p className="mt-2 break-words text-xl font-medium capitalize text-[#16213A]">{value}</p>
  </div>
);

const StatusPill: React.FC<{ status: InstitutionStatus }> = ({ status }) => (
  <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium capitalize ${
    status === 'active'
      ? 'bg-[#E4F1E8] text-[#1D5E3A]'
      : status === 'suspended'
        ? 'bg-[#FFF4D6] text-[#7A4A00]'
        : 'bg-[#FBE6E4] text-[#9B1C1C]'
  }`}>
    {status}
  </span>
);

const ErrorBanner: React.FC<{ message: string }> = ({ message }) => (
  <div role="alert" className="rounded-lg border border-[#F7C6C2] bg-[#FBE6E4] p-3 text-xs text-[#9B1C1C]">
    {message}
  </div>
);

const NoticeBanner: React.FC<{ message: string }> = ({ message }) => (
  <div role="status" className="rounded-lg border border-[#C8E4D1] bg-[#E4F1E8] p-3 text-xs text-[#1D5E3A]">
    {message}
  </div>
);
