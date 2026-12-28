import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  applicationsApi,
  type ApplicationWindowItem,
} from '../api/applications.api';
import { StudentApplicationDetailDrawer } from '../components/StudentApplicationDetailDrawer';
import { AdminEditApplicationModal } from '../components/AdminEditApplicationModal';
import { academicYearsApi } from '@/features/academic-years/api/academic-years.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';

function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildStudentRegistrationUrl(w: ApplicationWindowItem): string {
  const path = w.registrationPath || `/register/${w.publicId}`;
  return `${window.location.origin}${path}`;
}

export function AdminApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canManageWindows = hasPermission(user, PERMISSIONS.APPLICATIONS_MANAGE_WORKFLOW);
  const canExport = hasPermission(user, PERMISSIONS.APPLICATIONS_EXPORT);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [yearFilter, setYearFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [selectedAppId, setSelectedAppId] = React.useState<string | null>(null);
  const [editAppId, setEditAppId] = React.useState<string | null>(null);
  const [windowModalOpen, setWindowModalOpen] = React.useState(false);
  const [savedWindow, setSavedWindow] = React.useState<ApplicationWindowItem | null>(null);
  const [copiedWindowId, setCopiedWindowId] = React.useState<string | null>(null);

  const [winForm, setWinForm] = React.useState({
    academicYearPublicId: '',
    applicationRouteCode: 'CAP_FYUGP',
    routeName: 'Centralised Allotment Process (FYUGP)',
    opensAt: '2026-05-01T00:00',
    closesAt: '2026-06-30T23:59',
    status: 'OPEN',
    paymentRequired: true,
  });

  const openConfigureModal = (existing?: ApplicationWindowItem) => {
    setSavedWindow(null);
    if (existing) {
      setWinForm({
        academicYearPublicId: existing.academicYear?.publicId || '',
        applicationRouteCode: existing.applicationRouteCode,
        routeName: existing.routeName,
        opensAt: toDateTimeLocalValue(existing.opensAt),
        closesAt: toDateTimeLocalValue(existing.closesAt),
        status: existing.status,
        paymentRequired: existing.paymentRequired,
      });
    } else {
      setWinForm({
        academicYearPublicId: yearsQuery.data?.items?.[0]?.publicId || '',
        applicationRouteCode: 'CAP_FYUGP',
        routeName: 'Centralised Allotment Process (FYUGP)',
        opensAt: toDateTimeLocalValue(new Date().toISOString()),
        closesAt: toDateTimeLocalValue(
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        ),
        status: 'OPEN',
        paymentRequired: true,
      });
    }
    setWindowModalOpen(true);
  };

  const handleCopyRegistrationLink = async (w: ApplicationWindowItem) => {
    const url = buildStudentRegistrationUrl(w);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedWindowId(w.publicId);
      toast.success('Student primary registration link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedWindowId((prev) => (prev === w.publicId ? null : prev));
      }, 2000);
    } catch {
      toast.error('Unable to copy link. Please copy it manually.');
    }
  };

  const yearsQuery = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });

  const windowsQuery = useQuery({
    queryKey: ['admin', 'application-windows'],
    queryFn: applicationsApi.adminListWindows,
  });

  const appsQuery = useQuery({
    queryKey: ['admin', 'applications', { page, search, yearFilter, statusFilter }],
    queryFn: () =>
      applicationsApi.adminListApplications({
        page,
        limit: 20,
        search: search.trim() || undefined,
        academicYearPublicId: yearFilter || undefined,
        status: statusFilter || undefined,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'application', selectedAppId],
    queryFn: () => applicationsApi.adminGetApplication(selectedAppId!),
    enabled: Boolean(selectedAppId),
  });

  const editDetailQuery = useQuery({
    queryKey: ['admin', 'application', editAppId],
    queryFn: () => applicationsApi.adminGetApplication(editAppId!),
    enabled: Boolean(editAppId),
  });

  const historyQuery = useQuery({
    queryKey: ['admin', 'application-history', selectedAppId],
    queryFn: () => applicationsApi.adminGetStatusHistory(selectedAppId!),
    enabled: Boolean(selectedAppId),
  });

  const saveWindowMut = useMutation({
    mutationFn: () =>
      applicationsApi.adminUpsertWindow({
        ...winForm,
        opensAt: new Date(winForm.opensAt).toISOString(),
        closesAt: new Date(winForm.closesAt).toISOString(),
      }),
    onSuccess: (saved) => {
      toast.success(
        'Admission application window saved. Student primary registration link is ready.',
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'application-windows'] });
      setSavedWindow(saved);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const handleExportCsv = async () => {
    try {
      const res = await apiClient.get('/admin/applications/export', {
        params: {
          academicYearPublicId: yearFilter || undefined,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'applications-export.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Student Applications"
        description="Monitor student admission applications, completion progress, and configurable admission windows."
        actions={
          <div className="flex flex-wrap gap-2">
            {canManageWindows && (
              <Button variant="outline" onClick={() => openConfigureModal()}>
                <CalendarClock className="h-4 w-4" />
                Configure Window
              </Button>
            )}
            {canExport && (
              <Button variant="secondary" onClick={handleExportCsv}>
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            )}
          </div>
        }
      />

      {/* Configured Admission Windows & Student Primary Registration Links */}
      {(windowsQuery.data || []).length > 0 && (
        <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {(windowsQuery.data || []).map((w) => {
            const regUrl = buildStudentRegistrationUrl(w);
            const isCopied = copiedWindowId === w.publicId;
            return (
              <div
                key={w.publicId}
                className="rounded-lg border border-border bg-surface p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {w.routeName}
                      </span>
                      <Badge variant="default">
                        {w.academicYear?.code} · {w.applicationRouteCode}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-foreground-muted">
                      Opens: {formatDateTimeIST(w.opensAt)} · Closes:{' '}
                      <span className="font-medium text-foreground">
                        {formatDateTimeIST(w.closesAt)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {w.isRegistrationLinkActive ? (
                      <Badge variant="success">LINK ACTIVE</Badge>
                    ) : w.isExpired ? (
                      <Badge variant="danger">EXPIRED</Badge>
                    ) : (
                      <Badge variant={w.status === 'OPEN' ? 'warning' : 'muted'}>
                        {w.status}
                      </Badge>
                    )}
                    {canManageWindows && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openConfigureModal(w)}
                        title="Edit window configuration"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-3 rounded-md border border-border bg-slate-50 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground-muted">
                      <Link2 className="h-3.5 w-3.5 text-primary" />
                      Student Primary Registration Link
                    </span>
                    <span
                      className={`text-[11px] ${
                        w.isExpired
                          ? 'font-medium text-status-danger'
                          : 'text-foreground-muted'
                      }`}
                    >
                      {w.isExpired
                        ? 'Invalid (window closed)'
                        : `Valid until ${formatDateTimeIST(w.closesAt)}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={regUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="h-8 flex-1 rounded border border-border bg-surface px-2.5 font-mono text-xs text-foreground"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyRegistrationLink(w)}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-status-success" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </Button>
                    <a
                      href={regUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center justify-center rounded-md border border-border bg-surface px-2 text-foreground-muted hover:bg-slate-100 hover:text-foreground"
                      title="Open student registration link in new tab"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-border p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search application number or student name..."
              className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-4"
          >
            <option value="">All Academic Years</option>
            {(yearsQuery.data?.items || []).map((y) => (
              <option key={y.publicId} value={y.publicId}>
                {y.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-3"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="READY_FOR_SUBMISSION">Ready for Submission</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="AWAITING_PAYMENT">Awaiting Payment</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        {appsQuery.isLoading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : !appsQuery.data || appsQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No applications found"
              description="Applications will appear here once students register and start drafts under an open admission window."
              action={
                canManageWindows && (
                  <Button size="sm" onClick={() => openConfigureModal()}>
                    <Plus className="h-4 w-4" />
                    Open Admission Window
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Application No.</th>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Board / Stream</th>
                    <th className="px-4 py-3">Progress</th>
                    <th className="px-4 py-3">Status &amp; Payment</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appsQuery.data.items.map((row) => (
                    <tr key={row.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-primary">
                          {row.applicationNumber}
                        </p>
                        <p className="text-[11px] text-foreground-muted">
                          {row.academicYear} · {row.applicationRouteCode}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{row.studentName}</p>
                        <p className="text-xs text-foreground-muted">{row.maskedEmail || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>{row.boardName || '—'}</p>
                        <p className="text-foreground-muted">{row.streamName || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums font-medium">
                        {row.completionPercentage}%
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={row.status === 'COMPLETED' ? 'success' : 'warning'}>
                            {row.status}
                          </Badge>
                          <Badge variant="default">{row.paymentStatus}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedAppId(row.publicId)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                          {canManageWindows && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditAppId(row.publicId)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={appsQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      {/* Student Application Detail Drawer */}
      <StudentApplicationDetailDrawer
        open={Boolean(selectedAppId)}
        onClose={() => setSelectedAppId(null)}
        loading={detailQuery.isLoading}
        application={detailQuery.data}
        history={historyQuery.data || []}
        canEdit={canManageWindows}
        onEdit={() => {
          if (selectedAppId) setEditAppId(selectedAppId);
        }}
      />

      {/* Admin Edit Student Application Modal */}
      <AdminEditApplicationModal
        open={Boolean(editAppId) && Boolean(editDetailQuery.data)}
        onClose={() => setEditAppId(null)}
        application={editDetailQuery.data}
      />

      {/* Configure Admission Window Modal */}
      <Modal
        open={windowModalOpen}
        onClose={() => {
          setWindowModalOpen(false);
          setSavedWindow(null);
        }}
        title={
          savedWindow
            ? 'Student Primary Registration Link Ready'
            : 'Configure Admission Application Window'
        }
        description={
          savedWindow
            ? 'Share this link with prospective students for primary account registration. After registering and signing in, they can apply for admission.'
            : 'Controls when students can register via the primary registration link, start drafts, and submit applications.'
        }
      >
        {savedWindow ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
              <div>
                <p className="font-medium">
                  {savedWindow.routeName} ({savedWindow.academicYear?.code}) saved.
                </p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Window Opens: {formatDateTimeIST(savedWindow.opensAt)} · Closes:{' '}
                  <strong>{formatDateTimeIST(savedWindow.closesAt)}</strong>
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                Student Primary Registration Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={buildStudentRegistrationUrl(savedWindow)}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-9 flex-1 rounded-md border border-border bg-slate-50 px-3 font-mono text-xs text-foreground"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleCopyRegistrationLink(savedWindow)}
                >
                  {copiedWindowId === savedWindow.publicId ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Link
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-foreground-muted">
                This registration link automatically becomes invalid after{' '}
                <strong className="text-foreground">
                  {formatDateTimeIST(savedWindow.closesAt)}
                </strong>
                {!savedWindow.isRegistrationLinkActive && (
                  <span className="ml-1 text-status-danger">
                    (Currently{' '}
                    {savedWindow.isExpired
                      ? 'expired'
                      : `status is ${savedWindow.status}`}
                    .)
                  </span>
                )}
              </p>
            </div>

            <div className="flex justify-between gap-2 pt-2">
              <a
                href={buildStudentRegistrationUrl(savedWindow)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Registration Link
              </a>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSavedWindow(null)}
                >
                  Edit Window
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setWindowModalOpen(false);
                    setSavedWindow(null);
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveWindowMut.mutate();
            }}
            className="space-y-4"
          >
            <Select
              label="Academic Year"
              value={winForm.academicYearPublicId}
              onChange={(e) =>
                setWinForm({ ...winForm, academicYearPublicId: e.target.value })
              }
              required
            >
              <option value="">Select academic year...</option>
              {(yearsQuery.data?.items || []).map((y) => (
                <option key={y.publicId} value={y.publicId}>
                  {y.name} ({y.code})
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Route Code"
                value={winForm.applicationRouteCode}
                onChange={(e) =>
                  setWinForm({
                    ...winForm,
                    applicationRouteCode: e.target.value.toUpperCase(),
                  })
                }
                required
              />
              <Select
                label="Window Status"
                value={winForm.status}
                onChange={(e) => setWinForm({ ...winForm, status: e.target.value })}
              >
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="OPEN">Open</option>
                <option value="CLOSED">Closed</option>
              </Select>
            </div>
            <Input
              label="Route Display Name"
              value={winForm.routeName}
              onChange={(e) => setWinForm({ ...winForm, routeName: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Opens At"
                type="datetime-local"
                value={winForm.opensAt}
                onChange={(e) => setWinForm({ ...winForm, opensAt: e.target.value })}
                required
              />
              <Input
                label="Closes At"
                type="datetime-local"
                value={winForm.closesAt}
                onChange={(e) => setWinForm({ ...winForm, closesAt: e.target.value })}
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={winForm.paymentRequired}
                onChange={(e) =>
                  setWinForm({ ...winForm, paymentRequired: e.target.checked })
                }
              />
              Payment Required (Submitted applications await Level 9 payment)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setWindowModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saveWindowMut.isPending}>
                Save Window &amp; Get Registration Link
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
