import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileText,
  FileWarning,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { usePortalControls } from '@/features/system-settings/api/system-settings.api';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import {
  admissionConfirmationApi,
  AdmissionConfirmationItem,
} from '../api/admission-confirmation.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

type WorkspaceTab = 'students' | 'defects' | 'fees' | 'payments';

export function AdmissionConfirmationWorkspacePage() {
  const { user } = useAuth();
  const portalControls = usePortalControls();
  const isSuperAdminUser = Boolean(user?.roles.some((r) => r.code === 'SUPER_ADMIN'));
  const isCollegeAdmissionClosed = !isSuperAdminUser && !portalControls.collegeAdmissionOpen;
  const { activeAdmissionType, activeAdmissionCycle, availableCycles } =
    useAdmissionContext();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const streamCode = activeAdmissionType?.code ?? 'UG';

  const canManageFees = hasPermission(user, PERMISSIONS.ADMISSION_FEE_MANAGE);
  const canViewUnivPayments = hasPermission(user, PERMISSIONS.PAYMENT_VIEW_UNIVERSITY_SCOPE);
  const canCancelJoining = hasPermission(user, PERMISSIONS.JOINING_CANCEL);
  const canResolveDefects = Boolean(
    user?.roles.some((r) =>
      ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF'].includes(r.code),
    ),
  );
  const isUniversitySide = canResolveDefects;

  const initialTab = (searchParams.get('tab') as WorkspaceTab) || 'students';
  const [tab, setTab] = React.useState<WorkspaceTab>(initialTab);

  React.useEffect(() => {
    const paramTab = searchParams.get('tab') as WorkspaceTab | null;
    if (paramTab && ['students', 'defects', 'fees', 'payments'].includes(paramTab)) {
      setTab(paramTab);
    } else if (!paramTab) {
      setTab((prev) => (prev === 'defects' ? 'students' : prev));
    }
  }, [searchParams]);

  const switchTab = (next: WorkspaceTab) => {
    setTab(next);
    if (next === 'students') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: next });
    }
  };

  // University Fee Schedule form state
  const [selectedCycleId, setSelectedCycleId] = React.useState(
    activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '',
  );
  const [schedCode, setSchedCode] = React.useState('');
  const [schedName, setSchedName] = React.useState('');
  const [feeAmount, setFeeAmount] = React.useState('1500');

  // Student list search & filter
  const [studentSearch, setStudentSearch] = React.useState('');
  const [studentCollegeFilter, setStudentCollegeFilter] = React.useState('ALL');
  const [studentCourseFilter, setStudentCourseFilter] = React.useState('ALL');
  const [studentInterestFilter, setStudentInterestFilter] = React.useState('ALL');
  const [studentPaymentFilter, setStudentPaymentFilter] = React.useState('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = React.useState('ALL');

  // Focused Verification & Joining Modal state
  const [activeConfirmationId, setActiveConfirmationId] = React.useState<string | null>(null);
  const [showInlineDefectForm, setShowInlineDefectForm] = React.useState(false);
  const [inlineDefectCode, setInlineDefectCode] = React.useState('QUALIFYING_MARKLIST');
  const [inlineDefectReason, setInlineDefectReason] = React.useState('');
  const [inlineDefectAction, setInlineDefectAction] = React.useState('');
  const [cancelReason, setCancelReason] = React.useState('');

  // Separate Defect Memos Section state
  const [defectFilter, setDefectFilter] = React.useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [defectCollegeFilter, setDefectCollegeFilter] = React.useState('ALL');
  const [defectSearch, setDefectSearch] = React.useState('');
  const [newMemoOpen, setNewMemoOpen] = React.useState(false);
  const [newMemoStudentId, setNewMemoStudentId] = React.useState('');
  const [newMemoDocCode, setNewMemoDocCode] = React.useState('QUALIFYING_MARKLIST');
  const [newMemoReason, setNewMemoReason] = React.useState('');
  const [newMemoAction, setNewMemoAction] = React.useState('');
  const [memoDecisionRemarks, setMemoDecisionRemarks] = React.useState('');

  React.useEffect(() => {
    if (!selectedCycleId && (activeAdmissionCycle?.publicId || availableCycles[0]?.publicId)) {
      setSelectedCycleId(activeAdmissionCycle?.publicId ?? availableCycles[0]?.publicId ?? '');
    }
  }, [activeAdmissionCycle?.publicId, availableCycles, selectedCycleId]);

  const studentsQuery = useQuery({
    queryKey: ['admission-confirmation-students', activeAdmissionType?.publicId],
    queryFn: admissionConfirmationApi.listAdmissionStudents,
  });

  const detailQuery = useQuery({
    queryKey: ['admission-confirmation-detail', activeConfirmationId],
    queryFn: () => admissionConfirmationApi.getAdmissionStudentDetail(activeConfirmationId!),
    enabled: Boolean(activeConfirmationId),
  });

  const schedulesQuery = useQuery({
    queryKey: ['admission-fee-schedules', activeAdmissionType?.publicId],
    queryFn: admissionConfirmationApi.listFeeSchedules,
    enabled: tab === 'fees' && canManageFees,
  });

  const paymentsQuery = useQuery({
    queryKey: ['admission-payments-summary', activeAdmissionType?.publicId],
    queryFn: admissionConfirmationApi.getAdminPaymentSummary,
    enabled: tab === 'payments' && canViewUnivPayments,
  });

  const refreshStudentQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['admission-confirmation-students'] });
    if (activeConfirmationId) {
      queryClient.invalidateQueries({
        queryKey: ['admission-confirmation-detail', activeConfirmationId],
      });
    }
  };

  const createFeeMutation = useMutation({
    mutationFn: () =>
      admissionConfirmationApi.createFeeSchedule({
        admissionCyclePublicId: selectedCycleId,
        scheduleCode: schedCode,
        scheduleName: schedName,
        components: [
          {
            componentCode: 'UNIV_ADMISSION_FEE',
            componentName: 'University Admission Confirmation Fee',
            amountInr: Number(feeAmount) || 0,
            collectedBy: 'UNIVERSITY',
          },
        ],
      }),
    onSuccess: () => {
      toast.success('Fee schedule created in DRAFT status.');
      setSchedCode('');
      setSchedName('');
      queryClient.invalidateQueries({ queryKey: ['admission-fee-schedules'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const publishFeeMutation = useMutation({
    mutationFn: (id: string) => admissionConfirmationApi.publishFeeSchedule(id),
    onSuccess: () => {
      toast.success('Fee schedule published.');
      queryClient.invalidateQueries({ queryKey: ['admission-fee-schedules'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const studentActionMutation = useMutation({
    mutationFn: async ({
      id,
      action,
      docCode,
      docName,
    }: {
      id: string;
      action: 'report' | 'verify_doc' | 'verify_all' | 'temp_join' | 'perm_join' | 'convert';
      docCode?: string;
      docName?: string;
    }) => {
      if (action === 'report') return admissionConfirmationApi.recordReporting(id);
      if (action === 'verify_doc') {
        return admissionConfirmationApi.recordDocVerification(id, {
          documentCode: docCode || 'QUALIFYING_MARKLIST',
          documentName: docName || 'Qualifying Marklist',
          originalInspected: true,
          copyMatchesOriginal: 'YES',
          verificationStatus: 'VERIFIED',
          remarks: `Verified original ${docName || docCode} against student application.`,
        });
      }
      if (action === 'verify_all') {
        return admissionConfirmationApi.recordDocVerification(id, {
          documentCode: 'ORIGINAL_CHECKLIST',
          documentName: 'Marklist & Reservation/Weightage Originals',
          originalInspected: true,
          copyMatchesOriginal: 'YES',
          verificationStatus: 'VERIFIED',
          remarks: 'Marklist and applicable claim originals physically inspected and verified.',
        });
      }
      if (action === 'temp_join') return admissionConfirmationApi.temporaryJoin(id);
      if (action === 'perm_join') return admissionConfirmationApi.permanentJoin(id);
      return admissionConfirmationApi.convertToPermanent(id);
    },
    onSuccess: (_, vars) => {
      const msgMap: Record<string, string> = {
        report: 'Physical reporting confirmed.',
        verify_doc: `${vars.docName || 'Document'} verified successfully.`,
        verify_all: 'Original documents verified.',
        temp_join: 'Temporary joining recorded.',
        perm_join: 'Permanent admission confirmed.',
        convert: 'Converted to permanent admission.',
      };
      toast.success(msgMap[vars.action] || 'Admission status updated.');
      refreshStudentQueries();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const issueDefectMutation = useMutation({
    mutationFn: (payload: {
      confirmationId: string;
      documentCode: string;
      defectReason: string;
      requiredCorrectiveAction: string;
    }) =>
      admissionConfirmationApi.issueDefectMemo(payload.confirmationId, {
        documentCode: payload.documentCode,
        defectReason: payload.defectReason,
        requiredCorrectiveAction: payload.requiredCorrectiveAction,
      }),
    onSuccess: () => {
      toast.success('Defect memo issued and student notified.');
      setShowInlineDefectForm(false);
      setInlineDefectReason('');
      setInlineDefectAction('');
      setNewMemoOpen(false);
      setNewMemoStudentId('');
      setNewMemoReason('');
      setNewMemoAction('');
      refreshStudentQueries();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const defectDecisionMutation = useMutation({
    mutationFn: ({ memoId, resolve }: { memoId: string; resolve: boolean }) =>
      resolve
        ? admissionConfirmationApi.resolveDefectMemo(memoId, memoDecisionRemarks || undefined)
        : admissionConfirmationApi.rejectDefectMemo(memoId, memoDecisionRemarks || undefined),
    onSuccess: (_, vars) => {
      toast.success(
        vars.resolve
          ? 'Defect memo solved & student Re-Admitted to join the same college.'
          : 'Defect memo rejected.',
      );
      setMemoDecisionRemarks('');
      refreshStudentQueries();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const cancelJoiningMutation = useMutation({
    mutationFn: () => {
      if (!activeConfirmationId) throw new Error('Select a student first.');
      return admissionConfirmationApi.cancelJoining(
        activeConfirmationId,
        cancelReason.trim() || 'Joining cancelled by college officer.',
      );
    },
    onSuccess: () => {
      toast.success('Joining cancelled with audit trail.');
      setCancelReason('');
      refreshStudentQueries();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const allStudents = React.useMemo(
    () => studentsQuery.data ?? [],
    [studentsQuery.data],
  );

  // Flatten all defect memos across allotted students for the separate Defect Memos section
  const allDefectMemos = React.useMemo(() => {
    const items: Array<{
      student: AdmissionConfirmationItem;
      memo: NonNullable<AdmissionConfirmationItem['defectMemos']>[number];
    }> = [];
    for (const s of allStudents) {
      for (const m of s.defectMemos ?? []) {
        items.push({ student: s, memo: m });
      }
    }
    return items;
  }, [allStudents]);

  const openDefectsCount = allDefectMemos.filter(
    ({ memo }) => !['RESOLVED', 'REJECTED', 'CANCELLED'].includes(memo.status),
  ).length;

  const studentColleges = React.useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const s of allStudents) {
      const col = s.college;
      if (!col?.name) continue;
      const key = col.publicId || col.collegeCode || col.name;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          label: col.collegeCode ? `${col.collegeCode} — ${col.name}` : col.name,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allStudents]);

  const studentCourses = React.useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const s of allStudents) {
      const course = s.studentAllotment?.offering?.collegeCourse?.course;
      if (!course?.programmeName) continue;
      const key = course.programmeCode || course.programmeName;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          label: course.programmeCode
            ? `${course.programmeName} (${course.programmeCode})`
            : course.programmeName,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allStudents]);

  const isRejectedOrCancelled = (r: AdmissionConfirmationItem) =>
    r.documentVerificationStatus === 'REJECTED' ||
    r.application?.status === 'REJECTED' ||
    r.joiningStatus === 'JOINING_CANCELLED' ||
    r.responseStatus === 'DECLINED' ||
    r.responseStatus === 'EXPIRED';

  const filteredStudents = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return allStudents.filter((r) => {
      if (studentCollegeFilter !== 'ALL') {
        const colKey = r.college?.publicId || r.college?.collegeCode || r.college?.name || '';
        if (colKey !== studentCollegeFilter) return false;
      }
      if (studentCourseFilter !== 'ALL') {
        const course = r.studentAllotment?.offering?.collegeCourse?.course;
        const courseKey = course?.programmeCode || course?.programmeName || '';
        if (courseKey !== studentCourseFilter) return false;
      }
      if (studentInterestFilter === 'INTERESTED' && r.responseStatus !== 'ACCEPTED') {
        return false;
      }
      if (studentInterestFilter === 'DECLINED' && r.responseStatus !== 'DECLINED') {
        return false;
      }
      if (studentInterestFilter === 'NOT_MARKED' && r.responseStatus !== 'PENDING') {
        return false;
      }
      if (studentPaymentFilter === 'PAID' && r.paymentStatus !== 'SUCCESS') {
        return false;
      }
      if (
        studentPaymentFilter === 'PENDING' &&
        !['NOT_STARTED', 'INITIATED', 'PENDING', 'RECONCILIATION_REQUIRED'].includes(
          r.paymentStatus,
        )
      ) {
        return false;
      }
      if (studentPaymentFilter === 'FAILED' && r.paymentStatus !== 'FAILED') {
        return false;
      }
      if (studentPaymentFilter === 'NOT_REQUIRED' && r.paymentStatus !== 'NOT_REQUIRED') {
        return false;
      }
      if (studentStatusFilter === 'ALLOTTED_ONLY' && r.joiningStatus !== 'NOT_JOINED') {
        return false;
      }
      if (studentStatusFilter === 'PERMANENTLY_JOINED' && r.joiningStatus !== 'PERMANENTLY_JOINED') {
        return false;
      }
      if (studentStatusFilter === 'TEMPORARILY_JOINED' && r.joiningStatus !== 'TEMPORARILY_JOINED') {
        return false;
      }
      if (studentStatusFilter === 'NOT_REPORTED' && r.reportingStatus !== 'NOT_REPORTED') {
        return false;
      }
      if (studentStatusFilter === 'REPORTED' && r.reportingStatus !== 'REPORTED') {
        return false;
      }
      if (
        studentStatusFilter === 'VERIFIED' &&
        r.documentVerificationStatus !== 'VERIFIED'
      ) {
        return false;
      }
      if (
        studentStatusFilter === 'DEFECT' &&
        r.documentVerificationStatus !== 'DEFECT_ISSUED' &&
        !(r.defectMemos ?? []).some((m) => !['RESOLVED', 'REJECTED', 'CANCELLED'].includes(m.status))
      ) {
        return false;
      }
      if (
        studentStatusFilter === 'JOINED' &&
        !['TEMPORARILY_JOINED', 'PERMANENTLY_JOINED'].includes(r.joiningStatus)
      ) {
        return false;
      }
      if (
        studentStatusFilter === 'REJECTED' &&
        r.documentVerificationStatus !== 'REJECTED' &&
        r.application?.status !== 'REJECTED'
      ) {
        return false;
      }
      if (studentStatusFilter === 'CANCELLED' && r.joiningStatus !== 'JOINING_CANCELLED') {
        return false;
      }
      if (
        studentStatusFilter === 'DECLINED' &&
        r.responseStatus !== 'DECLINED' &&
        r.responseStatus !== 'EXPIRED'
      ) {
        return false;
      }
      if (studentStatusFilter === 'REJECTED_ANY' && !isRejectedOrCancelled(r)) {
        return false;
      }
      if (!q) return true;
      return (
        (r.application?.applicationNumber || '').toLowerCase().includes(q) ||
        (r.application?.studentProfile?.fullName || '').toLowerCase().includes(q) ||
        (r.college?.name || '').toLowerCase().includes(q) ||
        (r.college?.collegeCode || '').toLowerCase().includes(q) ||
        (r.studentAllotment?.offering?.collegeCourse?.course?.programmeName || '')
          .toLowerCase()
          .includes(q) ||
        (r.studentAllotment?.offering?.collegeCourse?.course?.programmeCode || '')
          .toLowerCase()
          .includes(q) ||
        (r.studentAllotment?.categoryCode || '').toLowerCase().includes(q) ||
        (r.overallStatus || '').toLowerCase().includes(q)
      );
    });
  }, [
    allStudents,
    studentSearch,
    studentCollegeFilter,
    studentCourseFilter,
    studentInterestFilter,
    studentPaymentFilter,
    studentStatusFilter,
  ]);

  const filteredMemos = React.useMemo(() => {
    const q = defectSearch.trim().toLowerCase();
    return allDefectMemos.filter(({ student, memo }) => {
      const isClosed = ['RESOLVED', 'REJECTED', 'CANCELLED'].includes(memo.status);
      if (defectFilter === 'OPEN' && isClosed) return false;
      if (defectFilter === 'RESOLVED' && !isClosed) return false;
      if (defectCollegeFilter !== 'ALL') {
        const colKey =
          student.college?.publicId || student.college?.collegeCode || student.college?.name || '';
        if (colKey !== defectCollegeFilter) return false;
      }
      if (!q) return true;
      return (
        (memo.memoReference || '').toLowerCase().includes(q) ||
        (memo.documentCode || '').toLowerCase().includes(q) ||
        (memo.defectReason || '').toLowerCase().includes(q) ||
        (student.application?.applicationNumber || '').toLowerCase().includes(q) ||
        (student.application?.studentProfile?.fullName || '').toLowerCase().includes(q) ||
        (student.college?.name || '').toLowerCase().includes(q) ||
        (student.college?.collegeCode || '').toLowerCase().includes(q)
      );
    });
  }, [allDefectMemos, defectFilter, defectCollegeFilter, defectSearch]);

  const detail = detailQuery.data;
  const isMarklistVerified = Boolean(
    detail?.documentVerifications?.some(
      (v) => v.documentCode === 'QUALIFYING_MARKLIST' && v.verificationStatus === 'VERIFIED',
    ),
  );
  const isClaimsVerified = Boolean(
    detail?.documentVerifications?.some(
      (v) => v.documentCode === 'RESERVATION_WEIGHTAGE_CLAIMS' && v.verificationStatus === 'VERIFIED',
    ),
  );
  const detailOpenDefects = (detail?.defectMemos ?? []).filter(
    (m) => !['RESOLVED', 'REJECTED', 'CANCELLED'].includes(m.status),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${streamCode} Verification, Defect Memos & Joining`}
        description="Verify student marklists and reservation/weightage claims against physical originals, issue defect memos for mismatches, or complete temporary/permanent joining."
        actions={
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => switchTab('students')}
              className={
                tab === 'students'
                  ? 'inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3 py-1.5 text-xs font-semibold text-white'
                  : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
              }
            >
              <UserCheck className="h-3.5 w-3.5" /> Verification &amp; Joining ({allStudents.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('defects')}
              className={
                tab === 'defects'
                  ? 'inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3 py-1.5 text-xs font-semibold text-white'
                  : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
              }
            >
              <FileWarning className="h-3.5 w-3.5" /> Defect Memos
              {openDefectsCount > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {openDefectsCount}
                </span>
              )}
            </button>
            {canManageFees && (
              <button
                type="button"
                onClick={() => switchTab('fees')}
                className={
                  tab === 'fees'
                    ? 'inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
                }
              >
                <ClipboardCheck className="h-3.5 w-3.5" /> Fee Schedules
              </button>
            )}
            {canViewUnivPayments && (
              <button
                type="button"
                onClick={() => switchTab('payments')}
                className={
                  tab === 'payments'
                    ? 'inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
                }
              >
                <CreditCard className="h-3.5 w-3.5" /> SBI e-Pay
              </button>
            )}
          </div>
        }
      />

      {/* =====================================================================
          TAB 1: VERIFICATION & JOINING (ALLOTTED STUDENTS)
      ===================================================================== */}
      {tab === 'students' && (
        <div className="space-y-4">
          {isCollegeAdmissionClosed && (
            <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-bold text-red-900">
                  College Admission &amp; Joining Window is Currently CLOSED by University Super Admin
                </p>
                <p className="mt-0.5">
                  All student details are visible in read-only mode. Reporting, document verification, defect memos, and joining actions are disabled until reopened.
                </p>
              </div>
            </div>
          )}
          {/* Live KPI Strip — All Admission Statuses */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Card
              className="cursor-pointer border-l-4 border-l-blue-500 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('ALL')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Total Allotted</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                  {allStudents.length}
                </p>
              </CardContent>
            </Card>
            <Card
              className="cursor-pointer border-l-4 border-l-emerald-600 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('PERMANENTLY_JOINED')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Admitted (Perm.)</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                  {allStudents.filter((r) => r.joiningStatus === 'PERMANENTLY_JOINED').length}
                </p>
              </CardContent>
            </Card>
            <Card
              className="cursor-pointer border-l-4 border-l-amber-500 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('TEMPORARILY_JOINED')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Temp. Joined</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700">
                  {allStudents.filter((r) => r.joiningStatus === 'TEMPORARILY_JOINED').length}
                </p>
              </CardContent>
            </Card>
            <Card
              className="cursor-pointer border-l-4 border-l-indigo-500 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('VERIFIED')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Docs Verified</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-indigo-700">
                  {allStudents.filter((r) => r.documentVerificationStatus === 'VERIFIED').length}
                </p>
              </CardContent>
            </Card>
            <Card
              className="cursor-pointer border-l-4 border-l-orange-500 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('DEFECT')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Defect Memos</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600">
                  {
                    allStudents.filter(
                      (r) =>
                        r.documentVerificationStatus === 'DEFECT_ISSUED' ||
                        (r.defectMemos ?? []).some(
                          (m) => !['RESOLVED', 'REJECTED', 'CANCELLED'].includes(m.status),
                        ),
                    ).length
                  }
                </p>
              </CardContent>
            </Card>
            <Card
              className="cursor-pointer border-l-4 border-l-red-500 bg-white transition hover:shadow-sm"
              onClick={() => setStudentStatusFilter('REJECTED_ANY')}
            >
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Rejected / Cancelled</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-red-600">
                  {allStudents.filter((r) => isRejectedOrCancelled(r)).length}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Prominent Search & College / Course / Interest / Payment / Status Filter Bar */}
          <Card className="border-slate-200/90 bg-white shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                <input
                  type="search"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder={
                    isUniversitySide
                      ? 'Quick search by Application #, Student Name, College, Course, Quota, or Status...'
                      : 'Quick search by Application #, Student Name, Course, Quota, or Status...'
                  }
                  className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                />
                {studentSearch && (
                  <button
                    type="button"
                    onClick={() => setStudentSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div
                className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${
                  isUniversitySide && studentColleges.length > 0
                    ? 'lg:grid-cols-5'
                    : 'lg:grid-cols-4'
                }`}
              >
                {isUniversitySide && studentColleges.length > 0 && (
                  <select
                    aria-label="Filter by College"
                    value={studentCollegeFilter}
                    onChange={(e) => setStudentCollegeFilter(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Colleges ({studentColleges.length})</option>
                    {studentColleges.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label} ({c.count})
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Filter by Course"
                  value={studentCourseFilter}
                  onChange={(e) => setStudentCourseFilter(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="ALL">All Courses ({allStudents.length})</option>
                  {studentCourses.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Student Interest"
                  value={studentInterestFilter}
                  onChange={(e) => setStudentInterestFilter(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="ALL">All Student Responses</option>
                  <option value="INTERESTED">Accepted / Interested</option>
                  <option value="NOT_MARKED">Pending Response</option>
                  <option value="DECLINED">Declined Allotment</option>
                </select>

                <select
                  aria-label="Filter by Payment Status"
                  value={studentPaymentFilter}
                  onChange={(e) => setStudentPaymentFilter(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="ALL">All Payment Statuses</option>
                  <option value="PAID">Payment Verified (Paid)</option>
                  <option value="PENDING">Payment Pending / Not Started</option>
                  <option value="FAILED">Payment Failed</option>
                  <option value="NOT_REQUIRED">Fee Exempt (Not Required)</option>
                </select>

                <select
                  aria-label="Filter by Admission Status"
                  value={studentStatusFilter}
                  onChange={(e) => setStudentStatusFilter(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="ALL">All Admission Statuses</option>
                  <option value="PERMANENTLY_JOINED">Admitted (Permanently Joined)</option>
                  <option value="TEMPORARILY_JOINED">Temporarily Joined</option>
                  <option value="JOINED">All Joined (Temp + Perm)</option>
                  <option value="ALLOTTED_ONLY">Allotted (Not Joined Yet)</option>
                  <option value="NOT_REPORTED">Awaiting Reporting</option>
                  <option value="REPORTED">Reported</option>
                  <option value="VERIFIED">Docs Verified</option>
                  <option value="DEFECT">Defect Memo Issued</option>
                  <option value="REJECTED">Application / Verification Rejected</option>
                  <option value="CANCELLED">Joining Cancelled</option>
                  <option value="DECLINED">Allotment Declined / Expired</option>
                  <option value="REJECTED_ANY">All Rejected / Cancelled / Declined</option>
                </select>
              </div>

              {(studentSearch ||
                studentCollegeFilter !== 'ALL' ||
                studentCourseFilter !== 'ALL' ||
                studentInterestFilter !== 'ALL' ||
                studentPaymentFilter !== 'ALL' ||
                studentStatusFilter !== 'ALL') && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <p className="text-slate-600">
                    Showing <strong className="text-slate-900">{filteredStudents.length}</strong> of{' '}
                    <strong>{allStudents.length}</strong> allotted students
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentSearch('');
                      setStudentCollegeFilter('ALL');
                      setStudentCourseFilter('ALL');
                      setStudentInterestFilter('ALL');
                      setStudentPaymentFilter('ALL');
                      setStudentStatusFilter('ALL');
                    }}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
            <CardHeader className="border-b border-slate-100 bg-slate-50/70">
              <CardTitle className="text-base">
                Allotted Students — Verification &amp; Joining ({filteredStudents.length})
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                Click <strong>Verify &amp; Join</strong> on any student to review their marklist &amp; claims, issue a defect memo if needed, or record temporary/permanent joining.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {studentsQuery.isLoading ? (
                <div className="p-6">
                  <Skeleton className="h-44 w-full" />
                </div>
              ) : filteredStudents.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  No allotted students match the selected filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Student &amp; Application</th>
                        {isUniversitySide && <th className="px-4 py-3">College</th>}
                        <th className="px-4 py-3">Programme &amp; Quota</th>
                        <th className="px-4 py-3">Response / Payment</th>
                        <th className="px-4 py-3">Reporting &amp; Verification</th>
                        <th className="px-4 py-3">Admission / Joining Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s) => (
                        <tr key={s.publicId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {s.application?.studentProfile?.fullName ?? '—'}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {s.application?.applicationNumber ?? '—'} · Rank #
                              {s.studentAllotment?.rankUsed ?? '—'}
                            </p>
                            {s.application?.status === 'REJECTED' && (
                              <Badge variant="danger" className="mt-1">
                                Application Rejected
                              </Badge>
                            )}
                          </td>
                          {isUniversitySide && (
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-800">
                                {s.college?.collegeCode ?? '—'}
                              </p>
                              <p
                                className="max-w-[200px] truncate text-[11px] text-slate-500"
                                title={s.college?.name}
                              >
                                {s.college?.name ?? '—'}
                              </p>
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">
                              {s.studentAllotment?.offering?.collegeCourse?.course?.programmeName ??
                                '—'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Quota: {s.studentAllotment?.categoryCode ?? '—'} · Opt #
                              {s.studentAllotment?.allottedPriority ?? '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3 space-y-1">
                            <div>
                              {s.responseStatus === 'ACCEPTED' ? (
                                <Badge variant="success">Interested</Badge>
                              ) : s.responseStatus === 'DECLINED' ? (
                                <Badge variant="danger">Declined</Badge>
                              ) : s.responseStatus === 'EXPIRED' ? (
                                <Badge variant="danger">Expired</Badge>
                              ) : (
                                <Badge variant="default">Pending</Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Fee: <strong>{s.paymentStatus}</strong>
                            </p>
                          </td>
                          <td className="px-4 py-3 space-y-1">
                            <div>
                              <Badge
                                variant={s.reportingStatus === 'REPORTED' ? 'accent' : 'muted'}
                              >
                                {s.reportingStatus}
                              </Badge>
                            </div>
                            <div>
                              <Badge
                                variant={
                                  s.documentVerificationStatus === 'VERIFIED'
                                    ? 'success'
                                    : s.documentVerificationStatus === 'DEFECT_ISSUED' ||
                                        s.documentVerificationStatus === 'REJECTED'
                                      ? 'danger'
                                      : 'warning'
                                }
                              >
                                {s.documentVerificationStatus}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-4 py-3 space-y-1">
                            <div>
                              <Badge
                                variant={
                                  s.joiningStatus === 'PERMANENTLY_JOINED'
                                    ? 'success'
                                    : s.joiningStatus === 'TEMPORARILY_JOINED'
                                      ? 'warning'
                                      : s.joiningStatus === 'JOINING_CANCELLED'
                                        ? 'danger'
                                        : 'muted'
                                }
                              >
                                {s.joiningStatus === 'PERMANENTLY_JOINED'
                                  ? 'ADMITTED (PERMANENT)'
                                  : s.joiningStatus}
                              </Badge>
                            </div>
                            {s.overallStatus && (
                              <p className="text-[10px] font-medium text-slate-500">
                                {s.overallStatus.replace(/_/g, ' ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {s.reportingStatus === 'NOT_REPORTED' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isCollegeAdmissionClosed}
                                  title={
                                    isCollegeAdmissionClosed
                                      ? 'College admission is closed by Super Admin'
                                      : undefined
                                  }
                                  onClick={() =>
                                    studentActionMutation.mutate({
                                      id: s.publicId,
                                      action: 'report',
                                    })
                                  }
                                >
                                  Mark Reported
                                </Button>
                              )}
                              <Button
                                size="sm"
                                disabled={isCollegeAdmissionClosed}
                                title={
                                  isCollegeAdmissionClosed
                                    ? 'College admission is closed by Super Admin (read-only)'
                                    : undefined
                                }
                                onClick={() => {
                                  setShowInlineDefectForm(false);
                                  setActiveConfirmationId(s.publicId);
                                }}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                {isCollegeAdmissionClosed ? 'Closed (Read-Only)' : 'Verify & Join'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          TAB 2: SEPARATE DEDICATED DEFECT MEMOS SECTION
      ===================================================================== */}
      {tab === 'defects' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card className="border-l-4 border-l-slate-500 bg-white">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-slate-500">Total Defect Memos</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                  {allDefectMemos.length}
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500 bg-white">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-slate-500">Open / Pending Review</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-red-600">
                  {openDefectsCount}
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-emerald-600 bg-white">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-slate-500">Resolved / Closed</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                  {allDefectMemos.length - openDefectsCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
            <CardHeader className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Defect Memos &amp; Re-Admit (Same College) ({filteredMemos.length})
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">
                  {canResolveDefects
                    ? 'Review college-issued defect memos, pass a message to the college & student, and click Solve & Re-Admit so the student can join the same college.'
                    : 'Issue defect memos for marklist or claim mismatches. Once University Section / Admin solves & re-admits the student, they can join your college.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'OPEN', 'RESOLVED'] as const).map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={defectFilter === f ? 'primary' : 'outline'}
                    onClick={() => setDefectFilter(f)}
                  >
                    {f === 'ALL' ? 'All' : f === 'OPEN' ? 'Open' : 'Resolved'}
                  </Button>
                ))}
                <Button
                  size="sm"
                  disabled={isCollegeAdmissionClosed}
                  onClick={() => setNewMemoOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Issue Defect Memo
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              {/* Search (and College filter for University Side only) for Defect Memos */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Input
                  placeholder={
                    isUniversitySide
                      ? 'Search by Memo #, Application #, Student, College, or Reason...'
                      : 'Search by Memo #, Application #, Student, or Reason...'
                  }
                  value={defectSearch}
                  onChange={(e) => setDefectSearch(e.target.value)}
                  className="max-w-md text-xs"
                />
                {isUniversitySide && studentColleges.length > 0 && (
                  <select
                    aria-label="Filter Defect Memos by College"
                    value={defectCollegeFilter}
                    onChange={(e) => setDefectCollegeFilter(e.target.value)}
                    className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs font-medium"
                  >
                    <option value="ALL">All Colleges ({studentColleges.length})</option>
                    {studentColleges.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                )}
                {(defectSearch || defectCollegeFilter !== 'ALL') && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDefectSearch('');
                      setDefectCollegeFilter('ALL');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>

              {filteredMemos.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No defect memos found for this filter.
                </p>
              ) : (
                <>
                  {canResolveDefects && (
                    <Input
                      placeholder="Message to College & Student (sent when clicking Solve & Re-Admit or Reject below)"
                      value={memoDecisionRemarks}
                      onChange={(e) => setMemoDecisionRemarks(e.target.value)}
                      className="max-w-xl text-xs"
                    />
                  )}
                  <div className="space-y-3">
                    {filteredMemos.map(({ student, memo }) => {
                      const isClosed = ['RESOLVED', 'REJECTED', 'CANCELLED'].includes(memo.status);
                      return (
                        <div
                          key={memo.publicId}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-primary">
                                {memo.memoReference}
                              </span>
                              <Badge variant="default">{memo.documentCode}</Badge>
                              <span className="font-semibold text-slate-900">
                                {student.application?.studentProfile?.fullName ?? '—'}
                              </span>
                              <span className="font-mono text-slate-500">
                                ({student.application?.applicationNumber ?? '—'})
                              </span>
                              {isUniversitySide && student.college?.name && (
                                <Badge variant="accent">
                                  {student.college.collegeCode
                                    ? `${student.college.collegeCode} — ${student.college.name}`
                                    : student.college.name}
                                </Badge>
                              )}
                              {student.studentAllotment?.offering?.collegeCourse?.course
                                ?.programmeName && (
                                <span className="text-slate-600">
                                  ·{' '}
                                  {
                                    student.studentAllotment.offering.collegeCourse.course
                                      .programmeName
                                  }
                                </span>
                              )}
                            </div>
                            <Badge variant={memo.status === 'RESOLVED' ? 'success' : 'danger'}>
                              {memo.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <p className="text-slate-700">
                              <strong>Defect:</strong> {memo.defectReason}
                            </p>
                            <p className="text-slate-700">
                              <strong>Required Action:</strong> {memo.requiredCorrectiveAction}
                            </p>
                          </div>

                          {(memo.responses ?? []).length > 0 && (
                            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-2.5">
                              <p className="font-semibold text-blue-900">Student Response:</p>
                              {(memo.responses ?? []).map((r) => (
                                <p key={r.publicId} className="text-blue-900">
                                  {r.responseText}
                                  {r.correctedDocumentRef && ` (Ref: ${r.correctedDocumentRef})`}
                                </p>
                              ))}
                            </div>
                          )}

                          {memo.status === 'RESOLVED' && (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-emerald-900">
                              <p className="font-semibold">
                                Re-Admitted — Eligible to Join Same College
                              </p>
                              {memo.resolutionRemarks && (
                                <p className="mt-0.5">
                                  <strong>Admin / Section Message:</strong> {memo.resolutionRemarks}
                                </p>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setShowInlineDefectForm(false);
                                setActiveConfirmationId(student.publicId);
                              }}
                            >
                              Open Student Verification
                            </Button>
                            {!isClosed && canResolveDefects ? (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    defectDecisionMutation.mutate({
                                      memoId: memo.publicId,
                                      resolve: true,
                                    })
                                  }
                                  disabled={defectDecisionMutation.isPending}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Solve &amp; Re-Admit (Same College)
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    defectDecisionMutation.mutate({
                                      memoId: memo.publicId,
                                      resolve: false,
                                    })
                                  }
                                  disabled={defectDecisionMutation.isPending}
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Reject Memo
                                </Button>
                              </div>
                            ) : !isClosed ? (
                              <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                                Pending Super Admin / Section Staff action
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          UNIVERSITY ADMIN TABS (HIDDEN FOR COLLEGE USERS)
      ===================================================================== */}
      {tab === 'fees' && canManageFees && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create {streamCode} Admission Fee Schedule</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs"
              >
                <option value="">Select Cycle</option>
                {availableCycles.map((c) => (
                  <option key={c.publicId} value={c.publicId}>
                    {c.code}
                  </option>
                ))}
              </select>
              <Input
                placeholder={`Code (e.g. ${streamCode}-FEE-2025)`}
                value={schedCode}
                onChange={(e) => setSchedCode(e.target.value)}
              />
              <Input
                placeholder="Schedule Name"
                value={schedName}
                onChange={(e) => setSchedName(e.target.value)}
              />
              <Input
                type="number"
                placeholder="Amount (INR)"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
              />
              <Button
                disabled={
                  !selectedCycleId ||
                  !schedCode.trim() ||
                  !schedName.trim() ||
                  createFeeMutation.isPending
                }
                onClick={() => createFeeMutation.mutate()}
              >
                <Plus className="h-4 w-4" /> Create Draft
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Configured Fee Schedules ({schedulesQuery.data?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-foreground-muted">
                    <tr>
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 pr-3">Schedule Name</th>
                      <th className="py-2 pr-3">Components</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(schedulesQuery.data ?? []).map((s) => (
                      <tr key={s.publicId}>
                        <td className="py-2 pr-3 font-semibold">{s.scheduleCode}</td>
                        <td className="py-2 pr-3">{s.scheduleName}</td>
                        <td className="py-2 pr-3">
                          {(s.components ?? [])
                            .map((c) => `${c.componentName}: ₹${c.amountInr}`)
                            .join(', ')}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={s.status === 'PUBLISHED' ? 'success' : 'warning'}>
                            {s.status}
                          </Badge>
                        </td>
                        <td className="py-2 text-right">
                          {s.status === 'DRAFT' && (
                            <Button
                              size="sm"
                              onClick={() => publishFeeMutation.mutate(s.publicId)}
                            >
                              Publish
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'payments' && canViewUnivPayments && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Total Attempts</p>
                <p className="mt-1 text-2xl font-semibold">
                  {paymentsQuery.data?.summary.totalTransactions ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Server-Verified Paid</p>
                <p className="mt-1 text-2xl font-semibold text-status-success">
                  {paymentsQuery.data?.summary.verifiedSuccessCount ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Pending / Reconciliation</p>
                <p className="mt-1 text-2xl font-semibold text-status-warning">
                  {(paymentsQuery.data?.summary.pendingOrInitiatedCount ?? 0) +
                    (paymentsQuery.data?.summary.reconciliationRequiredCount ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-foreground-muted">Verified Collected Revenue</p>
                <p className="mt-1 text-2xl font-semibold text-primary">
                  ₹{paymentsQuery.data?.summary.verifiedCollectedRevenueInr ?? '0.00'}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                SBI e-Pay Transactions (Read-Only Server-Verified Ledger)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-foreground-muted">
                    <tr>
                      <th className="py-2 pr-3">Order #</th>
                      <th className="py-2 pr-3">SBI Ref</th>
                      <th className="py-2 pr-3">Application</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(paymentsQuery.data?.transactions ?? []).map((t) => (
                      <tr key={t.publicId}>
                        <td className="py-2 pr-3 font-medium">{t.merchantOrderNo}</td>
                        <td className="py-2 pr-3">{t.sbiTransactionRef ?? '—'}</td>
                        <td className="py-2 pr-3">
                          {t.admissionConfirmation?.application?.applicationNumber ?? '—'}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          ₹{t.requestedAmountInr}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={t.serverVerified ? 'success' : 'warning'}>
                            {t.internalStatus}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3">{t.receipt?.receiptNumber ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          FOCUSED STUDENT VERIFICATION & JOINING MODAL
          Focuses ONLY on Marklist + Reservation/Weightage Claims & Docs,
          with direct Defect Memo or Temp / Permanent Joining actions.
      ===================================================================== */}
      <Modal
        open={Boolean(activeConfirmationId)}
        onClose={() => {
          setActiveConfirmationId(null);
          setShowInlineDefectForm(false);
        }}
        title={
          detail
            ? `${detail.application?.studentProfile?.fullName || 'Student'} — Verification & Joining`
            : 'Student Verification & Joining'
        }
        description={
          detail
            ? `App #${detail.application?.applicationNumber || '—'} · ${detail.studentAllotment?.offering?.collegeCourse?.course?.programmeName || '—'} · Quota: ${detail.studentAllotment?.categoryCode || '—'} · Rank #${detail.studentAllotment?.rankUsed ?? '—'}`
            : 'Loading student verification data...'
        }
        maxWidthClass="max-w-4xl"
      >
        {detailQuery.isLoading || !detail ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="space-y-4 text-xs">
            {/* Step-by-step Visual Progress Bar */}
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4">
              {[
                {
                  step: '1. Reported',
                  done: detail.reportingStatus === 'REPORTED',
                  value: detail.reportingStatus,
                },
                {
                  step: '2. Marklist & Claims',
                  done: detail.documentVerificationStatus === 'VERIFIED',
                  value: detail.documentVerificationStatus,
                },
                {
                  step: '3. L9 Fee Status',
                  done:
                    detail.paymentStatus === 'SUCCESS' ||
                    detail.paymentStatus === 'NOT_REQUIRED',
                  value: detail.paymentStatus,
                },
                {
                  step: '4. Joining',
                  done: ['TEMPORARILY_JOINED', 'PERMANENTLY_JOINED'].includes(
                    detail.joiningStatus,
                  ),
                  value: detail.joiningStatus,
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className={`rounded-lg border p-2 ${
                    item.done
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {item.step}
                  </p>
                  <p
                    className={`mt-0.5 font-semibold ${
                      item.done ? 'text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Compact Identity Line */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-slate-600">
              <span>
                DOB: <strong className="text-slate-900">{detail.application?.studentProfile?.dateOfBirth || '—'}</strong>
              </span>
              <span>
                Gender: <strong className="text-slate-900">{detail.application?.studentProfile?.gender || '—'}</strong>
              </span>
              <span>
                Mobile: <strong className="text-slate-900">{detail.application?.studentProfile?.user?.mobile || '—'}</strong>
              </span>
              <span>
                Guardian: <strong className="text-slate-900">{detail.application?.studentProfile?.guardianName || '—'}</strong>
              </span>
            </div>

            {/* Scrollable Verification Body: ONLY Marklist + Claims & Docs */}
            <div className="max-h-[48vh] space-y-4 overflow-y-auto pr-1">
              {/* SECTION A: MARK LIST VERIFICATION */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-blue-50 p-1.5 text-blue-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        1. Qualifying Mark List Verification
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Compare the student&apos;s entered subject marks against the physical original marklist.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isMarklistVerified ? (
                      <Badge variant="success">Marklist Verified</Badge>
                    ) : (
                      detail.reportingStatus === 'REPORTED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            studentActionMutation.mutate({
                              id: detail.publicId,
                              action: 'verify_doc',
                              docCode: 'QUALIFYING_MARKLIST',
                              docName: 'Qualifying Examination Marklist',
                            })
                          }
                          disabled={studentActionMutation.isPending}
                        >
                          <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
                          Verify Marklist
                        </Button>
                      )
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setInlineDefectCode('QUALIFYING_MARKLIST');
                        setShowInlineDefectForm(true);
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      Marklist Defect
                    </Button>
                  </div>
                </div>

                {detail.application?.academicRecord ? (
                  <>
                    <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
                      <div>
                        <p className="text-[11px] text-slate-500">Board</p>
                        <p className="font-semibold text-slate-900">
                          {detail.application.academicRecord.board?.boardName || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Stream / Exam</p>
                        <p className="font-semibold text-slate-900">
                          {detail.application.academicRecord.stream?.streamName ||
                            detail.application.academicRecord.qualifyingExamName}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Register No / Year</p>
                        <p className="font-mono font-semibold text-slate-900">
                          {detail.application.academicRecord.registerNumber} (
                          {detail.application.academicRecord.passingYear})
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Total Marks</p>
                        <p className="font-bold tabular-nums text-primary">
                          {detail.application.academicRecord.totalObtainedMarks ?? '—'} /{' '}
                          {detail.application.academicRecord.totalMaximumMarks ?? '—'}
                        </p>
                      </div>
                    </div>

                    {(detail.application.academicRecord.subjectMarks ?? []).length > 0 && (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                            <tr>
                              <th className="px-3 py-2">Subject</th>
                              <th className="px-3 py-2 text-right">Obtained</th>
                              <th className="px-3 py-2 text-right">Max Marks</th>
                              <th className="px-3 py-2 text-right">Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(detail.application.academicRecord.subjectMarks ?? []).map((m, i) => (
                              <tr key={m.id ?? i}>
                                <td className="px-3 py-1.5 font-medium text-slate-800">
                                  {m.subjectNameSnapshot}{' '}
                                  <span className="font-mono text-slate-400">
                                    ({m.subjectCodeSnapshot})
                                  </span>
                                </td>
                                <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-slate-900">
                                  {m.obtainedMarks ?? '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-slate-600">
                                  {m.maximumMarksSnapshot}
                                </td>
                                <td className="px-3 py-1.5 text-right text-slate-600">
                                  {m.gradeValue || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-slate-500">No academic marklist record found on this application.</p>
                )}
              </div>

              {/* SECTION B: RESERVATION & WEIGHTAGE CLAIMS + SUPPORTING DOCUMENTS */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-teal-50 p-1.5 text-teal-600">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        2. Reservation &amp; Weightage Claims + Supporting Documents
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Verify original caste/NCL/EWS/income/NCC/NSS/weightage certificates claimed by the student.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isClaimsVerified ? (
                      <Badge variant="success">Claims Verified</Badge>
                    ) : (
                      detail.reportingStatus === 'REPORTED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            studentActionMutation.mutate({
                              id: detail.publicId,
                              action: 'verify_doc',
                              docCode: 'RESERVATION_WEIGHTAGE_CLAIMS',
                              docName: 'Reservation & Weightage Claim Certificates',
                            })
                          }
                          disabled={studentActionMutation.isPending}
                        >
                          <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
                          Verify Claims
                        </Button>
                      )
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const firstClaim = detail.application?.claims?.[0]?.claimCode;
                        setInlineDefectCode(firstClaim || 'RESERVATION_CLAIM_CERT');
                        setShowInlineDefectForm(true);
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      Claim Defect
                    </Button>
                  </div>
                </div>

                {(detail.application?.claims ?? []).length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-3 text-slate-500">
                    No reservation or weightage claims declared by this student (General / Open merit).
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Claim Type</th>
                          <th className="px-3 py-2">Claim Code</th>
                          <th className="px-3 py-2">Certificate #</th>
                          <th className="px-3 py-2">Issuing Authority</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(detail.application?.claims ?? []).map((c) => (
                          <tr key={c.publicId}>
                            <td className="px-3 py-2 font-semibold text-slate-800">{c.claimType}</td>
                            <td className="px-3 py-2 font-mono text-primary">{c.claimCode}</td>
                            <td className="px-3 py-2 font-mono">{c.certificateNumber || '—'}</td>
                            <td className="px-3 py-2">{c.issuingAuthority || '—'}</td>
                            <td className="px-3 py-2">
                              <Badge variant="default">{c.status}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Uploaded Documents List */}
                {(detail.application?.documents ?? []).length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Uploaded Supporting Documents ({(detail.application?.documents ?? []).length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(detail.application?.documents ?? []).map((doc) => {
                        const code = (doc.documentCode || doc.documentType || 'DOCUMENT').trim();
                        const fileName = doc.originalFileName || doc.originalFilename || '';
                        const alreadyVerified = detail.documentVerifications?.some(
                          (v) =>
                            (v.documentCode || '').toUpperCase() === code.toUpperCase() &&
                            v.verificationStatus === 'VERIFIED',
                        );
                        return (
                          <div
                            key={doc.publicId}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                          >
                            <div>
                              <p className="font-semibold text-slate-800">{code}</p>
                              {fileName && (
                                <p className="text-[10px] text-slate-500">{fileName}</p>
                              )}
                            </div>
                            {alreadyVerified ? (
                              <Badge variant="success">Verified</Badge>
                            ) : (
                              detail.reportingStatus === 'REPORTED' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    studentActionMutation.mutate({
                                      id: detail.publicId,
                                      action: 'verify_doc',
                                      docCode: code,
                                      docName: fileName || code,
                                    })
                                  }
                                >
                                  Verify
                                </Button>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Open Defect Alert Banner (if any) */}
              {detailOpenDefects.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/70 p-3 text-red-900">
                  <div className="flex items-center gap-2">
                    <FileWarning className="h-4 w-4 text-red-600" />
                    <span className="font-semibold">
                      {detailOpenDefects.length} Open Defect Memo(s) on this student
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveConfirmationId(null);
                      switchTab('defects');
                    }}
                  >
                    Manage in Defect Memos Section
                  </Button>
                </div>
              )}

              {/* Inline Issue Defect Memo Form (triggered from Marklist / Claim Defect button) */}
              {showInlineDefectForm && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-amber-950">
                      Issue Defect Memo for {detail.application?.applicationNumber}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowInlineDefectForm(false)}
                      className="text-xs font-medium text-amber-800 hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Input
                      label="Document / Claim Code"
                      value={inlineDefectCode}
                      onChange={(e) => setInlineDefectCode(e.target.value)}
                    />
                    <Input
                      label="Mismatch / Defect Reason *"
                      placeholder="e.g., Marks mismatch in Physics / Expired NCL"
                      value={inlineDefectReason}
                      onChange={(e) => setInlineDefectReason(e.target.value)}
                    />
                    <Input
                      label="Required Correction *"
                      placeholder="e.g., Submit original corrected certificate"
                      value={inlineDefectAction}
                      onChange={(e) => setInlineDefectAction(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      disabled={
                        !inlineDefectReason.trim() ||
                        !inlineDefectAction.trim() ||
                        issueDefectMutation.isPending
                      }
                      onClick={() =>
                        issueDefectMutation.mutate({
                          confirmationId: detail.publicId,
                          documentCode: inlineDefectCode,
                          defectReason: inlineDefectReason,
                          requiredCorrectiveAction: inlineDefectAction,
                        })
                      }
                    >
                      <FileWarning className="h-3.5 w-3.5" />
                      Confirm &amp; Issue Defect Memo
                    </Button>
                  </div>
                </div>
              )}

              {/* Optional Cancel Joining for already-joined students */}
              {canCancelJoining &&
                ['TEMPORARILY_JOINED', 'PERMANENTLY_JOINED'].includes(detail.joiningStatus) && (
                  <div className="flex flex-wrap items-end gap-2 rounded-xl border border-red-200 bg-red-50/40 p-3">
                    <div className="min-w-[200px] flex-1">
                      <Input
                        label="Cancel Joining Reason"
                        placeholder="Enter official reason to cancel joining..."
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancelJoiningMutation.mutate()}
                      disabled={cancelJoiningMutation.isPending}
                    >
                      Cancel Joining
                    </Button>
                  </div>
                )}
            </div>

            {/* Guided Decision Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowInlineDefectForm((prev) => !prev)}
              >
                <FileWarning className="h-3.5 w-3.5 text-amber-600" />
                {showInlineDefectForm ? 'Hide Defect Form' : 'Issue Defect Memo'}
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                {detail.reportingStatus === 'NOT_REPORTED' && (
                  <Button
                    size="sm"
                    onClick={() =>
                      studentActionMutation.mutate({ id: detail.publicId, action: 'report' })
                    }
                    disabled={studentActionMutation.isPending}
                  >
                    Step 1: Confirm Physical Reporting
                  </Button>
                )}

                {detail.reportingStatus === 'REPORTED' &&
                  detail.documentVerificationStatus !== 'VERIFIED' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        studentActionMutation.mutate({
                          id: detail.publicId,
                          action: 'verify_all',
                        })
                      }
                      disabled={studentActionMutation.isPending}
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Mark All Originals Verified
                    </Button>
                  )}

                {detail.reportingStatus === 'REPORTED' &&
                  detail.joiningStatus === 'NOT_JOINED' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          studentActionMutation.mutate({
                            id: detail.publicId,
                            action: 'temp_join',
                          })
                        }
                        disabled={studentActionMutation.isPending}
                      >
                        Temporary Join
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          studentActionMutation.mutate({
                            id: detail.publicId,
                            action: 'perm_join',
                          })
                        }
                        disabled={studentActionMutation.isPending}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Permanent Join
                      </Button>
                    </>
                  )}

                {detail.joiningStatus === 'TEMPORARILY_JOINED' && (
                  <Button
                    size="sm"
                    onClick={() =>
                      studentActionMutation.mutate({
                        id: detail.publicId,
                        action: 'convert',
                      })
                    }
                    disabled={studentActionMutation.isPending}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Convert to Permanent
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* =====================================================================
          MODAL: ISSUE NEW DEFECT MEMO (FROM SEPARATE DEFECT MEMOS SECTION)
      ===================================================================== */}
      <Modal
        open={newMemoOpen}
        onClose={() => setNewMemoOpen(false)}
        title="Issue Formal Defect Memo"
        description="Select an allotted student and specify the marklist or claim certificate defect."
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Allotted Student *
            </label>
            <select
              value={newMemoStudentId}
              onChange={(e) => setNewMemoStudentId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-white px-2.5 text-xs"
            >
              <option value="">Select student...</option>
              {allStudents.map((s) => (
                <option key={s.publicId} value={s.publicId}>
                  {s.application?.studentProfile?.fullName ?? '—'} (
                  {s.application?.applicationNumber ?? '—'})
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Document / Claim Code *"
            placeholder="e.g. QUALIFYING_MARKLIST, NCL_CERT, EWS_CERT, NCC"
            value={newMemoDocCode}
            onChange={(e) => setNewMemoDocCode(e.target.value)}
          />
          <Input
            label="Specific Defect Reason *"
            placeholder="Describe the mismatch or missing original..."
            value={newMemoReason}
            onChange={(e) => setNewMemoReason(e.target.value)}
          />
          <Input
            label="Required Corrective Action *"
            placeholder="What the student must submit/correct..."
            value={newMemoAction}
            onChange={(e) => setNewMemoAction(e.target.value)}
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button variant="outline" size="sm" onClick={() => setNewMemoOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={
                !newMemoStudentId ||
                !newMemoDocCode.trim() ||
                !newMemoReason.trim() ||
                !newMemoAction.trim() ||
                issueDefectMutation.isPending
              }
              onClick={() =>
                issueDefectMutation.mutate({
                  confirmationId: newMemoStudentId,
                  documentCode: newMemoDocCode,
                  defectReason: newMemoReason,
                  requiredCorrectiveAction: newMemoAction,
                })
              }
            >
              Issue Defect Memo
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
