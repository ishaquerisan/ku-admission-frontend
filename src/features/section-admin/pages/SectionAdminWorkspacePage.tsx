import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  sectionAdminApi,
  type SectionStudentItem,
} from '../api/section-admin.api';
import { TrialStudentApplicationForm } from '../components/TrialStudentApplicationForm';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

type SectionTab =
  | 'overview'
  | 'students'
  | 'corrections'
  | 'refunds'
  | 'trial'
  | 'memos'
  | 'special-routes';

export function SectionAdminWorkspacePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get('tab') as SectionTab | null;
  const validTabs: SectionTab[] = [
    'overview',
    'students',
    'corrections',
    'refunds',
    'trial',
    'memos',
    'special-routes',
  ];
  const [tab, setTab] = React.useState<SectionTab>(
    urlTab && validTabs.includes(urlTab) ? urlTab : 'overview',
  );

  React.useEffect(() => {
    const allowed: SectionTab[] = [
      'overview',
      'students',
      'corrections',
      'refunds',
      'trial',
      'memos',
      'special-routes',
    ];
    if (urlTab && allowed.includes(urlTab)) {
      setTab((prev) => (prev !== urlTab ? urlTab : prev));
    } else if (!urlTab) {
      setTab((prev) => (prev !== 'overview' ? 'overview' : prev));
    }
  }, [urlTab]);

  // Student search / verify / edit
  const [studentSearch, setStudentSearch] = React.useState('');
  const [studentPage, setStudentPage] = React.useState(1);
  const [editTarget, setEditTarget] = React.useState<SectionStudentItem | null>(null);
  const [editForm, setEditForm] = React.useState({
    fieldName: 'fullName',
    newValue: '',
    reason: '',
    affectsEligibilityOrIndex: false,
  });

  // Trial registration modal
  const [trialModalOpen, setTrialModalOpen] = React.useState(false);
  const [trialForm, setTrialForm] = React.useState({
    candidateName: 'Trial Candidate (Sandbox)',
    board: 'KERALA_HSE',
    stream: 'SCIENCE',
    totalMarks: '1120',
  });

  // Reconsider Memo modal
  const [memoModalOpen, setMemoModalOpen] = React.useState(false);
  const [memoStudentSearch, setMemoStudentSearch] = React.useState('');
  const [selectedMemoStudentLabel, setSelectedMemoStudentLabel] = React.useState('');
  const [memoForm, setMemoForm] = React.useState({
    memoType: 'RECONSIDER' as 'RE_ADMIT' | 'RECONSIDER',
    applicationPublicId: '',
    policyOrderReference: '',
    reason: '',
    conditionsText: '',
    validUntil: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
  });

  // Special route modal
  const [routeModalOpen, setRouteModalOpen] = React.useState(false);
  const [routeForm, setRouteForm] = React.useState({
    routeCode: '',
    routeName: '',
    routeCategory: 'SPORTS',
    policyOrderReference: '',
    seatPoolCode: '',
    responsibleSection: 'UG Admission Section',
    isAdditionalOverIntake: true,
    participatesInCentralAllotment: false,
  });

  const dashboardQuery = useQuery({
    queryKey: ['section-admin', 'dashboard'],
    queryFn: sectionAdminApi.getDashboard,
  });

  const studentsQuery = useQuery({
    queryKey: ['section-admin', 'students', studentSearch, studentPage],
    queryFn: () =>
      sectionAdminApi.searchStudents({
        search: studentSearch || undefined,
        page: studentPage,
        limit: 20,
      }),
    enabled: tab === 'students',
  });

  const memoStudentsQuery = useQuery({
    queryKey: ['section-admin', 'memo-students', memoStudentSearch],
    queryFn: () =>
      sectionAdminApi.searchStudents({
        search: memoStudentSearch.trim() || undefined,
        page: 1,
        limit: 25,
      }),
    enabled: memoModalOpen,
  });

  const correctionsQuery = useQuery({
    queryKey: ['section-admin', 'corrections'],
    queryFn: () => sectionAdminApi.listCorrections(),
    enabled: tab === 'corrections',
  });

  const refundsQuery = useQuery({
    queryKey: ['section-admin', 'refunds'],
    queryFn: () => sectionAdminApi.listRefunds(),
    enabled: tab === 'refunds',
  });

  const memosQuery = useQuery({
    queryKey: ['section-admin', 'memos', 'RECONSIDER'],
    queryFn: () => sectionAdminApi.listMemos('RECONSIDER'),
    enabled: tab === 'memos',
  });

  const specialRoutesQuery = useQuery({
    queryKey: ['section-admin', 'special-routes'],
    queryFn: sectionAdminApi.listSpecialRoutes,
    enabled: tab === 'special-routes',
  });

  const editProfileMutation = useMutation({
    mutationFn: () =>
      sectionAdminApi.controlledEditProfile(editTarget!.applicationPublicId, editForm),
    onSuccess: () => {
      toast.success('Student profile updated and audited.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'students'] });
      setEditTarget(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const decideCorrectionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      remarks,
    }: {
      id: string;
      decision: 'APPROVED' | 'REJECTED';
      remarks: string;
    }) => sectionAdminApi.decideCorrection(id, { decision, remarks }),
    onSuccess: () => {
      toast.success('Correction request processed.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'corrections'] });
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'dashboard'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const [activeRefundId, setActiveRefundId] = React.useState<string | null>(null);
  const [refundStatusInput, setRefundStatusInput] = React.useState<string>('UNDER_REVIEW');
  const [refundApprovedAmount, setRefundApprovedAmount] = React.useState<string>('');
  const [refundFinanceRef, setRefundFinanceRef] = React.useState<string>('');
  const [refundReplyInput, setRefundReplyInput] = React.useState<string>('');

  const reviewRefundMutation = useMutation({
    mutationFn: ({
      id,
      status,
      approvedAmountInr,
      financeOrGatewayReference,
      remarks,
    }: {
      id: string;
      status: string;
      approvedAmountInr?: string;
      financeOrGatewayReference?: string;
      remarks: string;
    }) =>
      sectionAdminApi.reviewRefund(id, {
        status,
        approvedAmountInr: approvedAmountInr || undefined,
        financeOrGatewayReference: financeOrGatewayReference || undefined,
        remarks,
      }),
    onSuccess: () => {
      toast.success('Refund status and reply updated.');
      setActiveRefundId(null);
      setRefundReplyInput('');
      setRefundFinanceRef('');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'refunds'] });
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'dashboard'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createTrialMutation = useMutation({
    mutationFn: () =>
      sectionAdminApi.createTrial({
        candidateName: trialForm.candidateName,
        samplePayload: {
          board: trialForm.board,
          stream: trialForm.stream,
          totalMarks: Number(trialForm.totalMarks) || 0,
        },
      }),
    onSuccess: () => {
      toast.success('Isolated TRIAL registration created in sandbox.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'trials'] });
      setTrialModalOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createMemoMutation = useMutation({
    mutationFn: () => sectionAdminApi.createMemo(memoForm),
    onSuccess: () => {
      toast.success('Memo drafted and queued for maker-checker approval.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'memos'] });
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'dashboard'] });
      setMemoModalOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const decideMemoMutation = useMutation({
    mutationFn: ({
      id,
      action,
      remarks,
    }: {
      id: string;
      action: 'APPROVE_AND_ISSUE' | 'REJECT';
      remarks: string;
    }) => sectionAdminApi.decideMemo(id, { action, remarks }),
    onSuccess: () => {
      toast.success('Memo decision recorded.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'memos'] });
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'dashboard'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const ROUTE_CATEGORY_DEFAULT_POOL: Record<string, string> = {
    SPORTS: 'SPORTS',
    MANAGEMENT: 'MANAGEMENT',
    COMMUNITY_MINORITY: 'COMMUNITY',
    DISABILITY: 'ADD_PWBD',
    ISLAND_REMOTE: 'ADD_ISLAND',
  };

  const createRouteMutation = useMutation({
    mutationFn: () =>
      sectionAdminApi.createSpecialRoute({
        ...routeForm,
        seatPoolCode:
          routeForm.seatPoolCode?.trim() ||
          ROUTE_CATEGORY_DEFAULT_POOL[routeForm.routeCategory] ||
          routeForm.routeCategory,
      }),
    onSuccess: () => {
      toast.success('Special admission route configured.');
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'special-routes'] });
      queryClient.invalidateQueries({ queryKey: ['section-admin', 'dashboard'] });
      setRouteModalOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const stats = dashboardQuery.data?.statistics;

  const allTabs: Array<{ key: SectionTab; label: string; permission?: string }> = [
    {
      key: 'overview',
      label: 'Live Statistics & Work Queue',
      permission: PERMISSIONS.SECTION_STATISTICS_VIEW,
    },
    {
      key: 'students',
      label: 'Student Verification & Profile Edit',
      permission: PERMISSIONS.SECTION_STUDENTS_VIEW,
    },
    {
      key: 'corrections',
      label: 'Correction Requests',
      permission: PERMISSIONS.SECTION_CORRECTIONS_PROCESS,
    },
    {
      key: 'refunds',
      label: 'Refunds (L9)',
      permission: PERMISSIONS.SECTION_REFUNDS_VIEW,
    },
    {
      key: 'trial',
      label: 'Trial Registration (Sandbox)',
      permission: PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE,
    },
    {
      key: 'memos',
      label: 'Re-Admit & Reconsider Memos',
      permission: PERMISSIONS.SECTION_MEMOS_ISSUE,
    },
    {
      key: 'special-routes',
      label: 'Special Routes (Sports / Community)',
      permission: PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE,
    },
  ];

  const tabs = allTabs.filter(
    (t) => !t.permission || hasPermission(user, t.permission),
  );

  React.useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.key === tab)) {
      setTab(tabs[0].key);
    }
  }, [tabs, tab]);

  const activeSectionMeta: Record<SectionTab, { title: string; description: string }> = {
    overview: {
      title: 'Live Statistics & Work Queue',
      description: 'Real-time university admission statistics, work queue, and section shortcuts.',
    },
    students: {
      title: 'Student Verification & Profile Edit',
      description: 'Search applicants, verify student profiles, and perform controlled audited edits.',
    },
    corrections: {
      title: 'Correction Requests',
      description: 'Review and process student data correction requests with audit trail.',
    },
    refunds: {
      title: 'Refunds (L9)',
      description: 'Review, approve, and reconcile Level 9 admission fee refund requests.',
    },
    trial: {
      title: 'Trial Registration (Sandbox)',
      description: 'Run isolated trial student registrations in sandbox mode without affecting live data.',
    },
    memos: {
      title: 'Student Reconsider Requests (Next Allotment)',
      description:
        'Review student requests to be reconsidered in the next allotment round (for missed payment, missed joining, or earlier non-consideration). Approved students are automatically included in the next allotment.',
    },
    'special-routes': {
      title: 'Special Routes (Sports / Community)',
      description: 'Configure and evaluate special admission routes such as Sports, Cultural, and Community quotas.',
    },
  };

  const currentMeta = activeSectionMeta[tab] ?? activeSectionMeta.overview;

  return (
    <div className="space-y-6">
      <PageHeader
        title={currentMeta.title}
        description={currentMeta.description}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => dashboardQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Live Stats
          </Button>
        }
      />

      {/* TAB 1: LIVE STATISTICS & WORK QUEUE */}
      {tab === 'overview' && (
        <div className="space-y-4">
          {dashboardQuery.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : stats ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Live Applications', value: stats.totalApplications, sub: `${stats.submittedOrCompletedApplications} submitted · ${stats.draftApplications} draft` },
                  { label: 'Allotted & Joined', value: stats.allottedStudents, sub: `Reported: ${stats.reportedAtCollege} · Perm: ${stats.permanentJoined}` },
                  { label: 'Verified Payments (L9)', value: `₹${stats.verifiedPaymentsTotalInr}`, sub: `${stats.paymentsSuccessfulCount} success · ${stats.paymentsPendingCount} pending` },
                  { label: 'Refund Queue', value: stats.pendingRefunds, sub: `${stats.refundedCount} reconciled refunds` },
                  { label: 'Open Corrections', value: stats.openCorrections, sub: 'Awaiting section decision' },
                  { label: 'Memos Awaiting Approval', value: stats.pendingMemos, sub: 'Maker-checker required' },
                  { label: 'Spot Sessions & Messages', value: stats.activeSpotSessions, sub: `${stats.unreadCollegeMessages} unread college threads` },
                  { label: 'Special Admission Routes', value: stats.activeSpecialRoutes, sub: `${stats.pendingSpecialClaims} claims pending review` },
                ].map((c) => (
                  <Card key={c.label}>
                    <CardContent className="p-4">
                      <p className="text-xs font-medium text-foreground-muted">{c.label}</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums">{c.value}</p>
                      <p className="mt-1 text-[11px] text-foreground-muted">{c.sub}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Section Module Quick Actions (Colleges, Programmes, Seat Matrix &amp; Spot Vacancies)</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {hasPermission(user, PERMISSIONS.COLLEGES_READ) && (
                    <Link to="/colleges"><Button size="sm" variant="outline">Manage Affiliated Colleges</Button></Link>
                  )}
                  {hasPermission(user, PERMISSIONS.COURSES_READ) && (
                    <Link to="/courses"><Button size="sm" variant="outline">Manage Programmes &amp; Courses</Button></Link>
                  )}
                  {hasPermission(user, PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ) && (
                    <Link to="/college-course-offerings"><Button size="sm" variant="outline">College-Course Offerings</Button></Link>
                  )}
                  {hasPermission(user, PERMISSIONS.SEAT_MATRIX_VIEW) && (
                    <Link to="/seat-matrix"><Button size="sm" variant="outline">Verify &amp; Update Seat Matrices</Button></Link>
                  )}
                  {hasPermission(user, PERMISSIONS.COLLEGE_VACANCY_VIEW) && (
                    <Link to="/college-operations"><Button size="sm" variant="outline">Update Spot Admission Vacancies</Button></Link>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 2: STUDENT VERIFICATION & CONTROLLED PROFILE EDIT */}
      {tab === 'students' && (
        <Card>
          <div className="border-b border-border p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value);
                  setStudentPage(1);
                }}
                placeholder="Search application number or student name..."
                className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm"
              />
            </div>
          </div>
          {studentsQuery.isLoading ? (
            <CardContent className="p-6"><Skeleton className="h-40 w-full" /></CardContent>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                    <tr>
                      <th className="px-4 py-3">Application</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">DOB / Gender</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(studentsQuery.data?.items || []).map((s) => (
                      <tr key={s.applicationPublicId}>
                        <td className="px-4 py-3 font-mono text-xs">{s.applicationNumber}</td>
                        <td className="px-4 py-3 font-medium">{s.fullName}</td>
                        <td className="px-4 py-3 text-xs text-foreground-muted">
                          {s.dateOfBirth || '—'} · {s.gender || '—'}
                        </td>
                        <td className="px-4 py-3"><Badge variant="default">{s.status}</Badge></td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditTarget(s);
                              setEditForm({
                                fieldName: 'fullName',
                                newValue: s.fullName,
                                reason: '',
                                affectsEligibilityOrIndex: false,
                              });
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Controlled Edit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {studentsQuery.data && (
                <Pagination meta={studentsQuery.data.meta} onPageChange={setStudentPage} />
              )}
            </>
          )}
        </Card>
      )}

      {/* TAB 3: CORRECTION REQUESTS */}
      {tab === 'corrections' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Student Correction Requests</CardTitle></CardHeader>
          <CardContent>
            {(correctionsQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No correction requests found.</p>
            ) : (
              <div className="space-y-3">
                {(correctionsQuery.data || []).map((c) => (
                  <div key={c.publicId} className="rounded-md border border-border p-3 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">
                        {c.requestNumber} — {c.studentName} ({c.applicationNumber})
                      </p>
                      <Badge variant={c.status === 'APPLIED' ? 'success' : 'warning'}>{c.status}</Badge>
                    </div>
                    <p className="text-xs text-foreground-muted">
                      Field: <strong>{c.fieldName}</strong> · Old: {c.existingValue || '—'} → New: <strong>{c.requestedValue}</strong>
                    </p>
                    <p className="text-xs">{c.explanation}</p>
                    {['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED'].includes(c.status) && (
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            decideCorrectionMutation.mutate({
                              id: c.publicId,
                              decision: 'APPROVED',
                              remarks: 'Verified and applied by Section Staff.',
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Apply
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            decideCorrectionMutation.mutate({
                              id: c.publicId,
                              decision: 'REJECTED',
                              remarks: 'Rejected due to insufficient evidence.',
                            })
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: REFUNDS */}
      {tab === 'refunds' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Student Fee Refund &amp; Reconciliation Queue
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(refundsQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">
                No refund requests in queue.
              </p>
            ) : (
              <div className="space-y-4">
                {(refundsQuery.data || []).map((r) => {
                  const isEditing = activeRefundId === r.publicId;
                  return (
                    <div
                      key={r.publicId}
                      className="space-y-3 rounded-xl border border-border bg-surface p-4 text-sm shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-foreground">
                            {r.refundReference} — {r.studentName} (
                            {r.applicationNumber})
                          </p>
                          <p className="mt-0.5 text-xs text-foreground-muted">
                            Payment:{' '}
                            <strong className="text-foreground">
                              {r.paymentLabel || r.paymentSourceType || 'University Fee'}
                            </strong>{' '}
                            · Order: <span className="font-mono">{r.merchantOrderNo}</span>
                          </p>
                        </div>
                        <Badge
                          variant={
                            r.status === 'RECONCILED_SUCCESS' || r.status === 'APPROVED'
                              ? 'success'
                              : r.status === 'REJECTED' || r.status === 'FAILED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {r.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-foreground-muted">Paid Amount: </span>
                          <strong className="tabular-nums">₹{r.paidAmountInr}</strong>
                        </div>
                        <div>
                          <span className="text-foreground-muted">Requested: </span>
                          <strong className="tabular-nums text-primary">
                            ₹{r.requestedAmountInr}
                          </strong>
                        </div>
                        <div>
                          <span className="text-foreground-muted">Approved: </span>
                          <strong className="tabular-nums text-emerald-700">
                            {r.approvedAmountInr ? `₹${r.approvedAmountInr}` : '—'}
                          </strong>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        <p>
                          <span className="font-semibold text-foreground">
                            Student Reason:{' '}
                          </span>
                          <span className="text-slate-700">{r.reason}</span>
                        </p>
                        {r.bankDetails && (
                          <div className="mt-1.5 rounded-lg border border-sky-200/80 bg-sky-50/60 p-2.5 text-xs">
                            <p className="font-semibold text-slate-800">
                              Student Bank Details for Refund
                            </p>
                            <p className="mt-0.5 text-slate-700">
                              Holder: <strong>{r.bankDetails.accountHolder}</strong> ·
                              Bank: <strong>{r.bankDetails.bankName}</strong>
                              {r.bankDetails.branch ? ` (${r.bankDetails.branch})` : ''}
                            </p>
                            <p className="mt-0.5 font-mono text-slate-700">
                              A/C: <strong>{r.bankDetails.accountNumber}</strong> · IFSC:{' '}
                              <strong>{r.bankDetails.ifscCode}</strong>
                            </p>
                          </div>
                        )}
                        {r.remarks && (
                          <p className="pt-1 text-primary">
                            <span className="font-semibold">Latest Admin Reply: </span>
                            {r.remarks}
                          </p>
                        )}
                        {r.financeOrGatewayReference && (
                          <p className="font-mono text-[11px] text-foreground-muted">
                            Finance / UTR Ref: {r.financeOrGatewayReference}
                          </p>
                        )}
                      </div>

                      {r.status !== 'RECONCILED_SUCCESS' && (
                        <div className="border-t border-border pt-2.5">
                          {!isEditing ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setActiveRefundId(r.publicId);
                                setRefundStatusInput(
                                  r.status === 'REQUESTED'
                                    ? 'APPROVED'
                                    : r.status === 'APPROVED'
                                      ? 'RECONCILED_SUCCESS'
                                      : 'UNDER_REVIEW',
                                );
                                setRefundApprovedAmount(
                                  r.approvedAmountInr || r.requestedAmountInr,
                                );
                                setRefundFinanceRef(r.financeOrGatewayReference || '');
                                setRefundReplyInput(r.remarks || '');
                              }}
                            >
                              Update Status &amp; Reply
                            </Button>
                          ) : (
                            <div className="space-y-3 rounded-lg border border-border bg-slate-50/70 p-3">
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <Select
                                  label="New Status"
                                  value={refundStatusInput}
                                  onChange={(e) => setRefundStatusInput(e.target.value)}
                                >
                                  <option value="UNDER_REVIEW">Under Review</option>
                                  <option value="CLARIFICATION_REQUIRED">
                                    Clarification Required
                                  </option>
                                  <option value="APPROVED">Approved</option>
                                  <option value="INITIATED">Initiated (Bank Transfer)</option>
                                  <option value="RECONCILED_SUCCESS">
                                    Reconciled Success (Refunded)
                                  </option>
                                  <option value="REJECTED">Rejected</option>
                                </Select>
                                <Input
                                  label="Approved Amount (INR)"
                                  value={refundApprovedAmount}
                                  onChange={(e) => setRefundApprovedAmount(e.target.value)}
                                />
                                <Input
                                  label="Finance Voucher / UTR Ref"
                                  placeholder="Required for Reconciled Success"
                                  value={refundFinanceRef}
                                  onChange={(e) => setRefundFinanceRef(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-medium text-foreground">
                                  Admin Reply / Remarks (visible to student)
                                </label>
                                <textarea
                                  rows={2}
                                  value={refundReplyInput}
                                  onChange={(e) => setRefundReplyInput(e.target.value)}
                                  placeholder="Enter your reply, status update note, or bank transfer details..."
                                  className="w-full rounded-md border border-border bg-white p-2 text-xs"
                                />
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  loading={reviewRefundMutation.isPending}
                                  disabled={!refundReplyInput.trim()}
                                  onClick={() =>
                                    reviewRefundMutation.mutate({
                                      id: r.publicId,
                                      status: refundStatusInput,
                                      approvedAmountInr: refundApprovedAmount.trim() || undefined,
                                      financeOrGatewayReference:
                                        refundFinanceRef.trim() || undefined,
                                      remarks: refundReplyInput.trim(),
                                    })
                                  }
                                >
                                  Save Status &amp; Send Reply
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setActiveRefundId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 5: ISOLATED TRIAL REGISTRATION SANDBOX */}
      {tab === 'trial' && (
        <TrialStudentApplicationForm
          onSubmitted={() => {
            queryClient.invalidateQueries({ queryKey: ['section-admin', 'trials'] });
          }}
        />
      )}

      {/* TAB 6: STUDENT RECONSIDER REQUESTS (NEXT ALLOTMENT) */}
      {tab === 'memos' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                Student Reconsider Requests ({(memosQuery.data || []).length})
              </CardTitle>
              <p className="mt-0.5 text-xs text-foreground-muted">
                Students who missed an earlier allotment (payment not completed or did not join college) submit reconsider requests here. Approved students are automatically considered in the next allotment run.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMemoForm((f) => ({ ...f, memoType: 'RECONSIDER' }));
                setMemoModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Manual Reconsider
            </Button>
          </CardHeader>
          <CardContent>
            {(memosQuery.data || []).length === 0 ? (
              <p className="py-4 text-sm text-foreground-muted">
                No student reconsider requests submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {(memosQuery.data || []).map((m) => (
                  <div
                    key={m.publicId}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-sm space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono text-primary">{m.memoNumber}</span> —{' '}
                        {m.studentName}{' '}
                        <span className="font-mono text-xs text-slate-500">
                          ({m.applicationNumber})
                        </span>
                      </p>
                      <Badge
                        variant={
                          m.status === 'ISSUED' || m.status === 'APPROVED'
                            ? 'success'
                            : m.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {m.status === 'ISSUED' || m.status === 'APPROVED'
                          ? 'APPROVED — INCLUDED IN NEXT ALLOTMENT'
                          : m.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Category: <strong>{m.policyOrderReference.replace(/_/g, ' ')}</strong> ·
                      Valid Until: {m.validUntil}
                    </p>
                    <p className="text-xs text-slate-800">
                      <strong>Student Reason:</strong> {m.reason}
                    </p>
                    {m.decisionRemarks && (
                      <p className="text-xs text-slate-600">
                        <strong>Admin Remarks:</strong> {m.decisionRemarks}
                      </p>
                    )}
                    {m.status === 'PENDING_APPROVAL' && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            decideMemoMutation.mutate({
                              id: m.publicId,
                              action: 'APPROVE_AND_ISSUE',
                              remarks:
                                'Approved for reconsideration — student will be considered in the next allotment round.',
                            })
                          }
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Approve for Next Allotment
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const remarks =
                              window.prompt('Enter rejection reason:') ||
                              'Reconsideration criteria not met.';
                            decideMemoMutation.mutate({
                              id: m.publicId,
                              action: 'REJECT',
                              remarks,
                            });
                          }}
                        >
                          Reject Request
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 7: CONFIGURABLE SPECIAL ADMISSION ROUTES */}
      {tab === 'special-routes' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Configurable Special Admission Routes</CardTitle>
              <p className="text-xs text-foreground-muted">
                Configure Sports, Community/Minority, Disability, Ex-Service, or other prospectus-backed routes with explicit policy order references.
              </p>
            </div>
            <Button size="sm" onClick={() => setRouteModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Configure Special Route
            </Button>
          </CardHeader>
          <CardContent>
            {(specialRoutesQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No special admission routes configured for this cycle.</p>
            ) : (
              <div className="space-y-3">
                {(specialRoutesQuery.data || []).map((r) => (
                  <div
                    key={r.publicId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {r.routeName}{' '}
                        <span className="font-mono text-xs text-foreground-muted">
                          ({r.routeCode})
                        </span>
                      </p>
                      <p className="text-xs text-foreground-muted">
                        Category: {r.routeCategory} · Order: {r.policyOrderReference} · Section:{' '}
                        {r.responsibleSection}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === 'ACTIVE' ? 'success' : 'muted'}>
                        {r.status} ({r.applicationCount} claims)
                      </Badge>
                      <Link to="/college-operations?tab=quotas">
                        <Button size="sm" variant="outline">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* MODAL: CONTROLLED PROFILE EDIT */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Controlled Student Profile Edit"
        description={editTarget ? `${editTarget.fullName} (${editTarget.applicationNumber})` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            editProfileMutation.mutate();
          }}
          className="space-y-3"
        >
          <Select
            label="Allowlisted Field"
            value={editForm.fieldName}
            onChange={(e) => setEditForm({ ...editForm, fieldName: e.target.value })}
          >
            <option value="fullName">Full Name</option>
            <option value="dateOfBirth">Date of Birth (YYYY-MM-DD)</option>
            <option value="gender">Gender</option>
            <option value="nationality">Nationality</option>
            <option value="placeOfBirth">Place of Birth</option>
            <option value="alternateMobile">Alternate Mobile</option>
            <option value="guardianName">Guardian Name</option>
            <option value="guardianMobile">Guardian Mobile</option>
          </Select>
          <Input
            label="New Value"
            value={editForm.newValue}
            onChange={(e) => setEditForm({ ...editForm, newValue: e.target.value })}
            required
          />
          <Input
            label="Mandatory Audit Reason"
            value={editForm.reason}
            onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" loading={editProfileMutation.isPending}>Save &amp; Audit</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: TRIAL REGISTRATION */}
      <Modal
        open={trialModalOpen}
        onClose={() => setTrialModalOpen(false)}
        title="Create Isolated Trial Registration (Sandbox)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTrialMutation.mutate();
          }}
          className="space-y-3"
        >
          <Input
            label="Sample Candidate Name"
            value={trialForm.candidateName}
            onChange={(e) => setTrialForm({ ...trialForm, candidateName: e.target.value })}
            required
          />
          <Input
            label="Board Code"
            value={trialForm.board}
            onChange={(e) => setTrialForm({ ...trialForm, board: e.target.value })}
          />
          <Input
            label="Stream"
            value={trialForm.stream}
            onChange={(e) => setTrialForm({ ...trialForm, stream: e.target.value })}
          />
          <Input
            label="Sample Total Marks"
            value={trialForm.totalMarks}
            onChange={(e) => setTrialForm({ ...trialForm, totalMarks: e.target.value })}
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setTrialModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createTrialMutation.isPending}>Create Sandbox Trial</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: ADD RECONSIDER MEMO */}
      <Modal
        open={memoModalOpen}
        onClose={() => setMemoModalOpen(false)}
        title="Add Reconsider Memo"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!memoForm.applicationPublicId) {
              toast.error('Please search and select a student application.');
              return;
            }
            createMemoMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="space-y-2">
            <label className="block text-xs font-semibold tracking-wide text-slate-700">
              Search &amp; Select Student Application *
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={memoStudentSearch}
                onChange={(e) => setMemoStudentSearch(e.target.value)}
                placeholder="Type application number or student name..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none"
              />
            </div>

            {memoForm.applicationPublicId && selectedMemoStudentLabel && (
              <div className="flex items-center justify-between rounded-lg border border-teal-300 bg-teal-50/60 px-3 py-2 text-xs">
                <span className="font-semibold text-teal-900">
                  Selected: {selectedMemoStudentLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMemoForm((f) => ({ ...f, applicationPublicId: '' }));
                    setSelectedMemoStudentLabel('');
                  }}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  Change
                </button>
              </div>
            )}

            <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/40 divide-y divide-slate-100">
              {memoStudentsQuery.isLoading ? (
                <p className="p-2.5 text-xs text-slate-500">Searching applications...</p>
              ) : (memoStudentsQuery.data?.items || []).length === 0 ? (
                <p className="p-2.5 text-xs text-slate-500">
                  No matching student applications found.
                </p>
              ) : (
                (memoStudentsQuery.data?.items || []).map((s) => {
                  const isSelected = memoForm.applicationPublicId === s.applicationPublicId;
                  const label = `${s.applicationNumber} — ${s.fullName}`;
                  return (
                    <button
                      key={s.applicationPublicId}
                      type="button"
                      onClick={() => {
                        setMemoForm((f) => ({ ...f, applicationPublicId: s.applicationPublicId }));
                        setSelectedMemoStudentLabel(label);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? 'bg-teal-50 font-semibold text-teal-900'
                          : 'hover:bg-white text-slate-700'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono font-semibold text-primary">
                          {s.applicationNumber}
                        </span>{' '}
                        — {s.fullName}
                      </span>
                      <Badge variant={isSelected ? 'success' : 'muted'}>
                        {isSelected ? 'Selected' : s.status}
                      </Badge>
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <Input
            label="University Policy / Order Reference"
            placeholder="e.g., KU/ACAD/MEMO/2026/01"
            value={memoForm.policyOrderReference}
            onChange={(e) => setMemoForm({ ...memoForm, policyOrderReference: e.target.value })}
            required
          />
          <Input
            label="Reason"
            value={memoForm.reason}
            onChange={(e) => setMemoForm({ ...memoForm, reason: e.target.value })}
            required
          />
          <Input
            label="Valid Until"
            type="date"
            value={memoForm.validUntil}
            onChange={(e) => setMemoForm({ ...memoForm, validUntil: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setMemoModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMemoMutation.isPending}>Submit for Approval</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: CONFIGURE SPECIAL ROUTE */}
      <Modal
        open={routeModalOpen}
        onClose={() => setRouteModalOpen(false)}
        title="Configure Special Admission Route"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createRouteMutation.mutate();
          }}
          className="space-y-3"
        >
          <Input
            label="Route Code"
            placeholder="e.g., UG-SPORTS-2026"
            value={routeForm.routeCode}
            onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value.toUpperCase() })}
            required
          />
          <Input
            label="Route Name"
            placeholder="e.g., UG Sports Quota Admission"
            value={routeForm.routeName}
            onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })}
            required
          />
          <Select
            label="Seat Matrix Quota Category"
            value={routeForm.routeCategory}
            onChange={(e) => {
              const cat = e.target.value;
              setRouteForm({
                ...routeForm,
                routeCategory: cat,
                seatPoolCode: ROUTE_CATEGORY_DEFAULT_POOL[cat] || cat,
              });
            }}
          >
            <option value="SPORTS">Sports Quota (SPORTS)</option>
            <option value="MANAGEMENT">Management Quota (MANAGEMENT)</option>
            <option value="COMMUNITY_MINORITY">Community Quota (COMMUNITY)</option>
            <option value="DISABILITY">PwBD Additional (ADD_PWBD)</option>
            <option value="ISLAND_REMOTE">Island Nominee (ADD_ISLAND)</option>
          </Select>
          <Input
            label="Policy / Prospectus Order Reference"
            placeholder="e.g., KU/FYUGP/2026/CL-9"
            value={routeForm.policyOrderReference}
            onChange={(e) => setRouteForm({ ...routeForm, policyOrderReference: e.target.value })}
            required
          />
          <Input
            label="Responsible Section"
            value={routeForm.responsibleSection}
            onChange={(e) => setRouteForm({ ...routeForm, responsibleSection: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setRouteModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createRouteMutation.isPending}>Save Route</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
