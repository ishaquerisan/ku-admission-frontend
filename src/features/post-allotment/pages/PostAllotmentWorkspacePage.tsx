import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { postAllotmentApi } from '../api/post-allotment.api';
import { collegeOperationsApi } from '@/features/college-operations/api/college-operations.api';
import { usePortalControls } from '@/features/system-settings/api/system-settings.api';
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
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

type TabKey = 'closeout' | 'quota' | 'college-registers' | 'final-dataset';

export function PostAllotmentWorkspacePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const isCollegeSide = Boolean(
    user?.roles.some((r) => ['COLLEGE_ADMIN', 'COLLEGE_STAFF'].includes(r.code)),
  );
  const portalControls = usePortalControls();
  const isFinalVerificationOpen = portalControls.finalAdmittedVerificationOpen;
  const canCloseout = hasPermission(user, PERMISSIONS.POST_ALLOTMENT_CLOSEOUT);
  const canProposeQuota = hasPermission(user, PERMISSIONS.COLLEGE_QUOTA_PROPOSE);
  const canDecideQuota = hasPermission(user, PERMISSIONS.SECTION_QUOTA_DECIDE);
  const canSubmitRegister = hasPermission(user, PERMISSIONS.COLLEGE_FINAL_REGISTER_SUBMIT);
  const canReviewRegister = hasPermission(user, PERMISSIONS.SECTION_FINAL_REGISTER_REVIEW);
  const canReconcile = hasPermission(user, PERMISSIONS.FINAL_DATASET_RECONCILE);
  const canApproveLock = hasPermission(user, PERMISSIONS.FINAL_DATASET_APPROVE_LOCK);
  const canExportExam = hasPermission(user, PERMISSIONS.EXAM_HANDOFF_EXPORT);

  const initialTab = searchParams.get('tab') as TabKey | null;
  const [tab, setTab] = React.useState<TabKey>(
    isCollegeSide
      ? 'college-registers'
      : initialTab && ['closeout', 'quota', 'college-registers', 'final-dataset'].includes(initialTab)
        ? initialTab
        : 'closeout',
  );

  // Final Admitted Students Verification state (Allotment + Spot + Quota)
  const [admittedSearch, setAdmittedSearch] = React.useState('');
  const [admittedCourseFilter, setAdmittedCourseFilter] = React.useState('ALL');
  const [admittedSourceFilter, setAdmittedSourceFilter] = React.useState<
    'ALL' | 'ALLOTMENT' | 'SPOT' | 'QUOTA'
  >('ALL');
  const [admittedPage, setAdmittedPage] = React.useState(1);
  const ADMITTED_PAGE_SIZE = 20;
  const [verifiedStudyingKeys, setVerifiedStudyingKeys] = React.useState<Record<string, boolean>>(
    {},
  );

  // College Quota Proposal Modal State (Sports / Management / Community / Special Quotas)
  const [proposeOpen, setProposeOpen] = React.useState(false);
  const [candidateSearch, setCandidateSearch] = React.useState('');
  const [quotaForm, setQuotaForm] = React.useState({
    courseOfferingPublicId: '',
    poolKey: '',
    applicationPublicId: '',
    policyOrderReference: '',
    evidenceReference: '',
    studentConsentRecorded: true,
  });

  const closeoutQuery = useQuery({
    queryKey: ['post-allotment', 'closeout'],
    queryFn: postAllotmentApi.previewCloseout,
    enabled: tab === 'closeout',
  });

  const quotaQuery = useQuery({
    queryKey: ['post-allotment', 'quota-proposals'],
    queryFn: () => postAllotmentApi.listQuotaProposals(),
    enabled: tab === 'quota',
  });

  const collegeVacanciesQuery = useQuery({
    queryKey: ['post-allotment', 'college-vacancies'],
    queryFn: () => collegeOperationsApi.getVacancies(),
    enabled: proposeOpen && canProposeQuota,
  });

  const quotaCandidatesQuery = useQuery({
    queryKey: [
      'post-allotment',
      'quota-candidates',
      quotaForm.courseOfferingPublicId,
      candidateSearch,
    ],
    queryFn: () =>
      postAllotmentApi.searchQuotaCandidates({
        courseOfferingPublicId: quotaForm.courseOfferingPublicId,
        search: candidateSearch,
      }),
    enabled: proposeOpen && canProposeQuota && Boolean(quotaForm.courseOfferingPublicId),
  });

  const COLLEGE_QUOTA_OPTIONS = [
    { poolCode: 'SPORTS', categoryCode: 'SPORTS', seatType: 'ADDITIONAL', label: 'Sports Quota (SPORTS)' },
    { poolCode: 'MANAGEMENT', categoryCode: 'MANAGEMENT', seatType: 'ADDITIONAL', label: 'Management Quota (MANAGEMENT)' },
    { poolCode: 'COMMUNITY', categoryCode: 'COMMUNITY', seatType: 'ADDITIONAL', label: 'Community Quota (COMMUNITY)' },
    { poolCode: 'CULTURAL', categoryCode: 'CULTURAL', seatType: 'ADDITIONAL', label: 'Cultural / Arts Quota (CULTURAL)' },
    { poolCode: 'PWD', categoryCode: 'PWD', seatType: 'ADDITIONAL', label: 'Differently Abled / PwD Quota (PWD)' },
    { poolCode: 'NRI', categoryCode: 'NRI', seatType: 'ADDITIONAL', label: 'NRI / Sponsored Quota (NRI)' },
    { poolCode: 'SPECIAL', categoryCode: 'SPECIAL', seatType: 'ADDITIONAL', label: 'Special / NCC / NSS / Ex-Servicemen Quota (SPECIAL)' },
  ];

  const selectedCourseVacancy = (collegeVacanciesQuery.data || []).find(
    (v) => v.courseOfferingPublicId === quotaForm.courseOfferingPublicId,
  );
  const availableQuotaPools = React.useMemo(() => {
    const matrixPools = selectedCourseVacancy?.pools || [];
    return COLLEGE_QUOTA_OPTIONS.map((opt) => {
      const matched = matrixPools.find(
        (p) =>
          p.poolCode.toUpperCase() === opt.poolCode ||
          p.categoryCode.toUpperCase() === opt.categoryCode,
      );
      return {
        poolCode: matched?.poolCode || opt.poolCode,
        categoryCode: matched?.categoryCode || opt.categoryCode,
        seatType: matched?.seatType || opt.seatType,
        label: matched
          ? `${opt.label} — Matrix Vacancy: ${matched.vacancy}`
          : `${opt.label} (College Quota Proposal)`,
      };
    });
  }, [selectedCourseVacancy]);

  const createQuotaMutation = useMutation({
    mutationFn: () => {
      const selectedPool = availableQuotaPools.find(
        (p) => `${p.poolCode}|${p.categoryCode}|${p.seatType}` === quotaForm.poolKey,
      );
      if (!selectedPool) {
        throw new Error('Select a valid quota category (Sports, Management, Community, etc.).');
      }
      return postAllotmentApi.createQuotaProposal({
        courseOfferingPublicId: quotaForm.courseOfferingPublicId,
        applicationPublicId: quotaForm.applicationPublicId,
        poolCode: selectedPool.poolCode,
        categoryCode: selectedPool.categoryCode,
        seatType: selectedPool.seatType,
        policyOrderReference: quotaForm.policyOrderReference.trim(),
        studentConsentRecorded: quotaForm.studentConsentRecorded,
        evidenceReference: quotaForm.evidenceReference.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success(
        'Quota admission proposal submitted! University Section / Admin can now approve it.',
      );
      setProposeOpen(false);
      setQuotaForm({
        courseOfferingPublicId: '',
        poolKey: '',
        applicationPublicId: '',
        policyOrderReference: '',
        evidenceReference: '',
        studentConsentRecorded: true,
      });
      setCandidateSearch('');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'quota-proposals'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const collegePreviewQuery = useQuery({
    queryKey: ['post-allotment', 'college-register-preview'],
    queryFn: postAllotmentApi.getCollegeRegisterPreview,
    enabled: tab === 'college-registers' && isCollegeSide,
  });

  const submissionsQuery = useQuery({
    queryKey: ['post-allotment', 'college-registers'],
    queryFn: postAllotmentApi.listCollegeRegisters,
    enabled: tab === 'college-registers',
  });

  const reconPreviewQuery = useQuery({
    queryKey: ['post-allotment', 'final-dataset-preview'],
    queryFn: postAllotmentApi.previewFinalDataset,
    enabled: tab === 'final-dataset' && canReconcile,
  });

  const datasetsQuery = useQuery({
    queryKey: ['post-allotment', 'final-datasets'],
    queryFn: postAllotmentApi.listFinalDatasets,
    enabled: tab === 'final-dataset',
  });

  const confirmCloseoutMutation = useMutation({
    mutationFn: (reason: string) =>
      postAllotmentApi.confirmCloseout({
        finalRoundPublicId: closeoutQuery.data?.preview.configuredFinalRound?.publicId,
        reason,
      }),
    onSuccess: () => {
      toast.success('Final central allotment close-out snapshot confirmed.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'closeout'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const decideQuotaMutation = useMutation({
    mutationFn: ({
      id,
      action,
      remarks,
    }: {
      id: string;
      action: 'APPROVE' | 'REJECT';
      remarks: string;
    }) => postAllotmentApi.decideQuotaProposal(id, { action, remarks }),
    onSuccess: () => {
      toast.success('Quota proposal decision recorded.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'quota-proposals'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const submitRegisterMutation = useMutation({
    mutationFn: () => {
      const total = collegePreviewQuery.data?.admittedStudents?.length ?? 0;
      const verified = Object.values(verifiedStudyingKeys).filter(Boolean).length;
      return postAllotmentApi.submitCollegeRegister({
        remarks: `Verified ${verified}/${total} admitted students (Allotment, Spot & Quota) currently studying at college.`,
      });
    },
    onSuccess: () => {
      toast.success('Final Admitted Students Verification submitted to University Section.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'college-registers'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const reviewRegisterMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      remarks,
    }: {
      id: string;
      decision: 'SECTION_APPROVED' | 'RETURNED_WITH_DISCREPANCIES';
      remarks: string;
    }) => postAllotmentApi.reviewCollegeRegister(id, { decision, remarks }),
    onSuccess: () => {
      toast.success('College register review recorded.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'college-registers'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const generateDatasetMutation = useMutation({
    mutationFn: postAllotmentApi.generateFinalDataset,
    onSuccess: () => {
      toast.success('Versioned final joined-student dataset snapshot generated.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'final-datasets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const approveDatasetMutation = useMutation({
    mutationFn: ({ id, ref }: { id: string; ref: string }) =>
      postAllotmentApi.approveFinalDataset(id, { approvalReference: ref }),
    onSuccess: () => {
      toast.success('Final admission dataset approved.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'final-datasets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const lockDatasetMutation = useMutation({
    mutationFn: ({ id, ref }: { id: string; ref: string }) =>
      postAllotmentApi.lockFinalDataset(id, { approvalReference: ref }),
    onSuccess: () => {
      toast.success('Final admission dataset permanently LOCKED for Exam Hand-Off.');
      queryClient.invalidateQueries({ queryKey: ['post-allotment', 'final-datasets'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const exportExamDataset = async (datasetPublicId: string, datasetCode: string) => {
    try {
      const result = await postAllotmentApi.exportExamDataset(datasetPublicId, {
        idempotencyKey: `HANDOFF-${datasetCode}`,
        format: 'JSON',
      });
      const blob = new Blob([JSON.stringify(result, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${result.batchCode}-exam-ready-dataset.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(
        `Exported ${result.recordCount} exam-ready student(s) (Batch ${result.batchCode}${result.idempotentReplay ? ' — idempotent replay' : ''}).`,
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const tabs: Array<{ key: TabKey; label: string; visible: boolean }> = [
    { key: 'closeout', label: 'Final Central Allotment Close-Out', visible: !isCollegeSide },
    { key: 'quota', label: 'College Quota Proposals', visible: !isCollegeSide },
    { key: 'college-registers', label: 'Final College Admission Registers', visible: true },
    { key: 'final-dataset', label: 'Final Joined-Student Dataset & Exam Hand-Off', visible: !isCollegeSide },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isCollegeSide
            ? 'Final Admitted Students Verification'
            : 'Post-Allotment Completion, Final Verification & Exam-Ready Dataset'
        }
        description={
          isCollegeSide
            ? 'Verify your college’s final admitted students, resolve any discrepancies, and submit final admission verification to the University Section.'
            : 'Close out the final central allotment round, review college quota proposals, verify final college admission registers, and lock the exam-ready joined-student dataset.'
        }
      />

      {!isCollegeSide && (
        <div className="flex flex-wrap gap-2 border-b border-border pb-2">
          {tabs
            .filter((t) => t.visible)
            .map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={
                  tab === t.key
                    ? 'rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-foreground-muted hover:bg-slate-100 hover:text-foreground'
                }
              >
                {t.label}
              </button>
            ))}
        </div>
      )}

      {/* TAB 1: FINAL CENTRAL ALLOTMENT CLOSE-OUT */}
      {tab === 'closeout' && (
        <div className="space-y-4">
          {closeoutQuery.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : closeoutQuery.data ? (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Central Allotment Close-Out Preview — {closeoutQuery.data.preview.cycleName}
                    </CardTitle>
                    <p className="text-xs text-foreground-muted">
                      Configured Final Round:{' '}
                      {closeoutQuery.data.preview.configuredFinalRound
                        ? `${closeoutQuery.data.preview.configuredFinalRound.roundName} (#${closeoutQuery.data.preview.configuredFinalRound.roundNumber})`
                        : 'Not configured yet'}
                    </p>
                  </div>
                  {canCloseout && (
                    <Button
                      size="sm"
                      loading={confirmCloseoutMutation.isPending}
                      onClick={() => {
                        const reason = window.prompt(
                          'Enter official close-out reason / university order reference:',
                          'Post-Third Allotment central close-out confirmed.',
                        );
                        if (reason) confirmCloseoutMutation.mutate(reason);
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Close-Out Snapshot
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Active Allotments', val: closeoutQuery.data.preview.activeAllotments },
                    { label: 'Accepted', val: closeoutQuery.data.preview.acceptedAllotments },
                    { label: 'Reported at College', val: closeoutQuery.data.preview.reportedAtCollege },
                    { label: 'Payment Confirmed (L9)', val: closeoutQuery.data.preview.paymentConfirmed },
                    { label: 'Docs Verified', val: closeoutQuery.data.preview.documentsVerified },
                    { label: 'Temporary Joined', val: closeoutQuery.data.preview.temporaryJoined },
                    { label: 'Permanent Joined', val: closeoutQuery.data.preview.permanentJoined },
                    { label: 'Open Blocking Defects', val: closeoutQuery.data.preview.openBlockingDefects },
                  ].map((m) => (
                    <div key={m.label} className="rounded-md border border-border p-3">
                      <p className="text-xs text-foreground-muted">{m.label}</p>
                      <p className="text-xl font-bold tabular-nums">{m.val}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 2: COLLEGE QUOTA PROPOSALS */}
      {tab === 'quota' && (
        <>
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  College Quota Admission Proposals (Sports, Management, Community &amp; Special Quotas)
                </CardTitle>
                <p className="mt-0.5 text-xs text-foreground-muted">
                  Colleges submit eligible candidates against approved Level 6 quota vacancies; University Section / Admin reviews and approves the seat.
                </p>
              </div>
              {canProposeQuota && isCollegeSide && (
                <Button size="sm" onClick={() => setProposeOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Propose Quota Student
                </Button>
              )}
            </CardHeader>
            <CardContent>
            {(quotaQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No college quota admission proposals submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {(quotaQuery.data || []).map((p) => (
                  <div key={p.publicId} className="rounded-md border border-border p-3 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">
                        {p.proposalReference} — {p.studentName} ({p.applicationNumber})
                      </p>
                      <Badge variant={p.status === 'APPROVED' ? 'success' : 'warning'}>{p.status}</Badge>
                    </div>
                    <p className="text-xs text-foreground-muted">
                      {p.collegeName} · {p.programmeName} · Pool: {p.poolCode} / {p.categoryCode} · Order: {p.policyOrderReference}
                    </p>
                    {canDecideQuota && p.status === 'SUBMITTED' && (
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            decideQuotaMutation.mutate({
                              id: p.publicId,
                              action: 'APPROVE',
                              remarks: 'Quota entitlement and live vacancy verified.',
                            })
                          }
                        >
                          Approve Quota Seat
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            decideQuotaMutation.mutate({
                              id: p.publicId,
                              action: 'REJECT',
                              remarks: 'Quota proposal rejected.',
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

          <Modal
            open={proposeOpen}
            onClose={() => setProposeOpen(false)}
            title="Propose Quota-Based Admission (Sports / Management / Special)"
            description="Select a course and approved quota pool with live vacancy, then choose the eligible applicant."
            maxWidthClass="max-w-2xl"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createQuotaMutation.mutate();
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  1. Course / Programme *
                </label>
                <select
                  required
                  value={quotaForm.courseOfferingPublicId}
                  onChange={(e) =>
                    setQuotaForm({
                      ...quotaForm,
                      courseOfferingPublicId: e.target.value,
                      poolKey: '',
                    })
                  }
                  className="h-9 w-full rounded-md border border-border bg-white px-2.5 text-xs"
                >
                  <option value="">Select course...</option>
                  {(collegeVacanciesQuery.data || []).map((v) => (
                    <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                      {v.programmeName} ({v.programmeCode}) — Live Vacancy: {v.totalVacancy}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  2. Quota Category (Sports / Management / Community / Special) *
                </label>
                <select
                  required
                  disabled={!quotaForm.courseOfferingPublicId}
                  value={quotaForm.poolKey}
                  onChange={(e) => setQuotaForm({ ...quotaForm, poolKey: e.target.value })}
                  className="h-9 w-full rounded-md border border-border bg-white px-2.5 text-xs disabled:bg-slate-100"
                >
                  <option value="">
                    {quotaForm.courseOfferingPublicId
                      ? 'Select Sports / Management / Community / Special quota...'
                      : 'Select a course first'}
                  </option>
                  {availableQuotaPools.map((p) => {
                    const key = `${p.poolCode}|${p.categoryCode}|${p.seatType}`;
                    return (
                      <option key={key} value={key}>
                        {p.label}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-2">
                <Input
                  label="3. Search Eligible Applicant (by Application # or Name)"
                  placeholder="Type application number (e.g. KU-2026-...) or student name..."
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                />
                <select
                  required
                  value={quotaForm.applicationPublicId}
                  onChange={(e) =>
                    setQuotaForm({ ...quotaForm, applicationPublicId: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-border bg-white px-2.5 text-xs"
                >
                  <option value="">
                    {quotaCandidatesQuery.isLoading
                      ? 'Searching applicants...'
                      : `Select applicant (${(quotaCandidatesQuery.data || []).length} found)...`}
                  </option>
                  {(quotaCandidatesQuery.data || []).map((c) => (
                    <option key={c.applicationPublicId} value={c.applicationPublicId}>
                      #{c.rankPosition} — {c.applicationNumber} — {c.studentName} (Index {c.finalScore})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="4. Policy / University Order Reference *"
                  placeholder="e.g. KU-SPORTS-QUOTA-2026 / MGMT-ORD-01"
                  value={quotaForm.policyOrderReference}
                  onChange={(e) =>
                    setQuotaForm({ ...quotaForm, policyOrderReference: e.target.value })
                  }
                  required
                />
                <Input
                  label="Evidence / Certificate Reference (Optional)"
                  placeholder="e.g. Sports Council Cert #1234 / Rank Proof"
                  value={quotaForm.evidenceReference}
                  onChange={(e) =>
                    setQuotaForm({ ...quotaForm, evidenceReference: e.target.value })
                  }
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={quotaForm.studentConsentRecorded}
                  onChange={(e) =>
                    setQuotaForm({ ...quotaForm, studentConsentRecorded: e.target.checked })
                  }
                />
                Student consent and original quota certificate verification recorded at college
              </label>

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <Button type="button" variant="outline" onClick={() => setProposeOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={createQuotaMutation.isPending}
                  disabled={
                    !quotaForm.courseOfferingPublicId ||
                    !quotaForm.poolKey ||
                    !quotaForm.applicationPublicId ||
                    !quotaForm.policyOrderReference.trim() ||
                    !quotaForm.studentConsentRecorded
                  }
                >
                  Submit Quota Proposal
                </Button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* TAB 3: FINAL ADMITTED STUDENTS VERIFICATION (ALLOTMENT + SPOT + QUOTA) */}
      {tab === 'college-registers' && (() => {
        const allAdmitted = collegePreviewQuery.data?.admittedStudents ?? [];
        const allotmentCount = allAdmitted.filter((s) => s.admissionSource === 'ALLOTMENT').length;
        const spotCount = allAdmitted.filter((s) => s.admissionSource === 'SPOT').length;
        const quotaCount = allAdmitted.filter((s) => s.admissionSource === 'QUOTA').length;
        const verifiedCount = allAdmitted.filter((s) => verifiedStudyingKeys[s.recordKey]).length;

        const admittedCourses = Array.from(
          new Map(
            allAdmitted.map((s) => [
              s.programmeCode || s.programmeName,
              {
                key: s.programmeCode || s.programmeName,
                label:
                  s.programmeCode && s.programmeCode !== '—'
                    ? `${s.programmeName} (${s.programmeCode})`
                    : s.programmeName,
              },
            ]),
          ).values(),
        ).sort((a, b) => a.label.localeCompare(b.label));

        const q = admittedSearch.trim().toLowerCase();
        const filteredAdmitted = allAdmitted.filter((s) => {
          const cKey = s.programmeCode || s.programmeName;
          if (admittedCourseFilter !== 'ALL' && cKey !== admittedCourseFilter) return false;
          if (admittedSourceFilter !== 'ALL' && s.admissionSource !== admittedSourceFilter) {
            return false;
          }
          if (!q) return true;
          return (
            s.studentName.toLowerCase().includes(q) ||
            s.applicationNumber.toLowerCase().includes(q) ||
            s.programmeName.toLowerCase().includes(q) ||
            s.quotaOrPool.toLowerCase().includes(q)
          );
        });

        const allFilteredVerified =
          filteredAdmitted.length > 0 &&
          filteredAdmitted.every((s) => verifiedStudyingKeys[s.recordKey]);

        const totalAdmittedPages = Math.max(
          1,
          Math.ceil(filteredAdmitted.length / ADMITTED_PAGE_SIZE),
        );
        const safeAdmittedPage = Math.min(admittedPage, totalAdmittedPages);
        const paginatedAdmitted = filteredAdmitted.slice(
          (safeAdmittedPage - 1) * ADMITTED_PAGE_SIZE,
          safeAdmittedPage * ADMITTED_PAGE_SIZE,
        );

        const toggleVerifyAllFiltered = () => {
          setVerifiedStudyingKeys((prev) => {
            const next = { ...prev };
            for (const s of filteredAdmitted) {
              next[s.recordKey] = !allFilteredVerified;
            }
            return next;
          });
        };

        return (
          <div className="space-y-4">
            {isCollegeSide && !isFinalVerificationOpen && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">
                    Final Admitted Students Verification Window is Currently CLOSED by University Admin
                  </p>
                  <p className="mt-0.5 text-amber-900">
                    All admitted students (Allotment, Spot &amp; Quota) are shown below in view-only mode. Verification controls will appear once Super Admin enables &ldquo;Final Admitted Students Verification Window&rdquo; in System Settings.
                  </p>
                </div>
              </div>
            )}

            {isCollegeSide && collegePreviewQuery.isLoading && (
              <Skeleton className="h-56 w-full" />
            )}

            {isCollegeSide && collegePreviewQuery.data && (
              <>
                {/* KPI Strip */}
                <div
                  className={`grid grid-cols-2 gap-3 ${
                    isFinalVerificationOpen ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
                  }`}
                >
                  <Card className="border-l-4 border-l-blue-500 bg-white">
                    <CardContent className="p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Total Admitted</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                        {allAdmitted.length}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-l-4 border-l-indigo-500 bg-white">
                    <CardContent className="p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Central Allotment</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                        {allotmentCount}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-l-4 border-l-violet-500 bg-white">
                    <CardContent className="p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Spot Admission</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                        {spotCount}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-l-4 border-l-amber-500 bg-white">
                    <CardContent className="p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Quota Admission</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                        {quotaCount}
                      </p>
                    </CardContent>
                  </Card>
                  {isFinalVerificationOpen && (
                    <Card className="border-l-4 border-l-emerald-600 bg-white">
                      <CardContent className="p-3.5">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Verified Studying
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                          {verifiedCount} / {allAdmitted.length}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Search & Course / Admission Source Filter Bar */}
                <Card className="border-slate-200/90 bg-white shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                      <input
                        type="search"
                        value={admittedSearch}
                        onChange={(e) => {
                          setAdmittedSearch(e.target.value);
                          setAdmittedPage(1);
                        }}
                        placeholder="Quick search by Student Name, Application #, Course, or Quota..."
                        className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                      />
                      {admittedSearch && (
                        <button
                          type="button"
                          onClick={() => {
                            setAdmittedSearch('');
                            setAdmittedPage(1);
                          }}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <select
                        aria-label="Filter by Course"
                        value={admittedCourseFilter}
                        onChange={(e) => {
                          setAdmittedCourseFilter(e.target.value);
                          setAdmittedPage(1);
                        }}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                      >
                        <option value="ALL">All Courses ({admittedCourses.length})</option>
                        {admittedCourses.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by Admission Source"
                        value={admittedSourceFilter}
                        onChange={(e) => {
                          setAdmittedSourceFilter(
                            e.target.value as 'ALL' | 'ALLOTMENT' | 'SPOT' | 'QUOTA',
                          );
                          setAdmittedPage(1);
                        }}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                      >
                        <option value="ALL">
                          All Admission Sources ({allAdmitted.length})
                        </option>
                        <option value="ALLOTMENT">Central Allotment ({allotmentCount})</option>
                        <option value="SPOT">Spot Admission ({spotCount})</option>
                        <option value="QUOTA">Quota Admission ({quotaCount})</option>
                      </select>
                    </div>
                  </CardContent>
                </Card>

                {/* All Admitted Students Verification Table */}
                <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
                  <CardHeader className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {isFinalVerificationOpen
                          ? `Final Admitted Students — Currently Studying Verification (${filteredAdmitted.length})`
                          : `Final Admitted Students List (${filteredAdmitted.length})`}
                      </CardTitle>
                      <p className="mt-0.5 text-xs text-foreground-muted">
                        {isFinalVerificationOpen
                          ? `Verify every admitted student (Allotment, Spot & Quota) is currently studying at ${collegePreviewQuery.data.college?.name || 'your college'} before final submission.`
                          : `All admitted students (Allotment, Spot & Quota) at ${collegePreviewQuery.data.college?.name || 'your college'}.`}
                      </p>
                    </div>
                    {isFinalVerificationOpen && (
                      <div className="flex flex-wrap items-center gap-2">
                        {filteredAdmitted.length > 0 && (
                          <Button size="sm" variant="outline" onClick={toggleVerifyAllFiltered}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {allFilteredVerified
                              ? 'Uncheck Filtered'
                              : 'Verify All Filtered Currently Studying'}
                          </Button>
                        )}
                        {canSubmitRegister && (
                          <Button
                            size="sm"
                            loading={submitRegisterMutation.isPending}
                            disabled={allAdmitted.length > 0 && verifiedCount < allAdmitted.length}
                            title={
                              verifiedCount < allAdmitted.length
                                ? 'Verify all admitted students are currently studying first'
                                : undefined
                            }
                            onClick={() => submitRegisterMutation.mutate()}
                          >
                            <Send className="h-3.5 w-3.5" />
                            Submit Verified Students ({verifiedCount}/{allAdmitted.length})
                          </Button>
                        )}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="p-0">
                    {filteredAdmitted.length === 0 ? (
                      <p className="p-6 text-sm text-foreground-muted">
                        No admitted students found for this filter.
                      </p>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-border bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                              <tr>
                                <th className="px-4 py-3">Student &amp; Application</th>
                                <th className="px-4 py-3">Course / Programme</th>
                                <th className="px-4 py-3">Admission Via</th>
                                <th className="px-4 py-3">Quota / Pool</th>
                                <th className="px-4 py-3">Status</th>
                                {isFinalVerificationOpen && (
                                  <th className="px-4 py-3 text-right">Currently Studying</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {paginatedAdmitted.map((s) => {
                                const checked = Boolean(verifiedStudyingKeys[s.recordKey]);
                                return (
                                  <tr
                                    key={s.recordKey}
                                    className={
                                      isFinalVerificationOpen && checked
                                        ? 'bg-emerald-50/40'
                                        : 'hover:bg-slate-50/70'
                                    }
                                  >
                                    <td className="px-4 py-3">
                                      <p className="font-semibold text-slate-900">
                                        {s.studentName}
                                      </p>
                                      <p className="font-mono text-[11px] text-slate-500">
                                        {s.applicationNumber}
                                      </p>
                                    </td>
                                    <td className="px-4 py-3">
                                      <p className="font-medium text-slate-800">
                                        {s.programmeName}
                                      </p>
                                      <p className="font-mono text-[11px] text-slate-500">
                                        {s.programmeCode}
                                      </p>
                                    </td>
                                    <td className="px-4 py-3">
                                      <Badge
                                        variant={
                                          s.admissionSource === 'ALLOTMENT'
                                            ? 'primary'
                                            : s.admissionSource === 'SPOT'
                                              ? 'accent'
                                              : 'warning'
                                        }
                                      >
                                        {s.admissionSource === 'ALLOTMENT'
                                          ? 'Central Allotment'
                                          : s.admissionSource === 'SPOT'
                                            ? 'Spot Admission'
                                            : 'Quota Admission'}
                                      </Badge>
                                    </td>
                                    <td className="px-4 py-3 font-mono font-medium text-slate-700">
                                      {s.quotaOrPool}
                                    </td>
                                    <td className="px-4 py-3">
                                      <Badge variant="success">{s.joiningStatus}</Badge>
                                    </td>
                                    {isFinalVerificationOpen && (
                                      <td className="px-4 py-3 text-right">
                                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-slate-800">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={(e) =>
                                              setVerifiedStudyingKeys((prev) => ({
                                                ...prev,
                                                [s.recordKey]: e.target.checked,
                                              }))
                                            }
                                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                          />
                                          <span
                                            className={
                                              checked ? 'text-emerald-700' : 'text-slate-500'
                                            }
                                          >
                                            {checked ? 'Verified Studying' : 'Confirm Studying'}
                                          </span>
                                        </label>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                        <Pagination
                          meta={{
                            page: safeAdmittedPage,
                            limit: ADMITTED_PAGE_SIZE,
                            totalItems: filteredAdmitted.length,
                            totalPages: totalAdmittedPages,
                          }}
                          onPageChange={setAdmittedPage}
                        />
                      </>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submitted Final Verification History</CardTitle>
              </CardHeader>
              <CardContent>
                {(submissionsQuery.data || []).length === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No final verification submissions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {(submissionsQuery.data || []).map((s) => (
                      <div
                        key={s.publicId}
                        className="space-y-1 rounded-md border border-border p-3 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-medium">
                            {s.submissionReference} — {s.collegeName} (v{s.versionNumber})
                          </p>
                          <Badge variant={s.status === 'SECTION_APPROVED' ? 'success' : 'warning'}>
                            {s.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-foreground-muted">
                          Discrepancies: {s.discrepancyCount} · Submitted{' '}
                          {new Date(s.submittedAt).toLocaleString()}
                        </p>
                        {s.reviewRemarks && (
                          <p className="text-xs text-slate-600">{s.reviewRemarks}</p>
                        )}
                        {canReviewRegister && s.status === 'SUBMITTED' && (
                          <div className="flex gap-2 pt-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                reviewRegisterMutation.mutate({
                                  id: s.publicId,
                                  decision: 'SECTION_APPROVED',
                                  remarks: 'Verified against system totals and Level 9 records.',
                                })
                              }
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Approve Verification
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const rem = window.prompt('Enter discrepancy return reason:');
                                if (!rem) return;
                                reviewRegisterMutation.mutate({
                                  id: s.publicId,
                                  decision: 'RETURNED_WITH_DISCREPANCIES',
                                  remarks: rem,
                                });
                              }}
                            >
                              Return with Discrepancies
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* TAB 4: FINAL JOINED-STUDENT DATASET & EXAM HAND-OFF */}
      {tab === 'final-dataset' && (
        <div className="space-y-4">
          {canReconcile && reconPreviewQuery.data && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">
                    Live Joined-Student Reconciliation Preview — {reconPreviewQuery.data.cycleName}
                  </CardTitle>
                  <p className="text-xs text-foreground-muted">
                    Only permanently joined, verified, defect-free students enter the Exam-Ready bucket.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => reconPreviewQuery.refetch()}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-run Check
                  </Button>
                  <Button
                    size="sm"
                    loading={generateDatasetMutation.isPending}
                    onClick={() => generateDatasetMutation.mutate()}
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Generate Versioned Snapshot
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-4">
                  <p className="text-xs font-medium text-emerald-800">INCLUDED — EXAM READY</p>
                  <p className="text-2xl font-bold tabular-nums text-emerald-900">
                    {reconPreviewQuery.data.counts.includedExamReady}
                  </p>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50/50 p-4">
                  <p className="text-xs font-medium text-amber-800">HELD (Temp Joined / Docs / Defects)</p>
                  <p className="text-2xl font-bold tabular-nums text-amber-900">
                    {reconPreviewQuery.data.counts.held}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-700">EXCLUDED (Cancelled / Not Joined)</p>
                  <p className="text-2xl font-bold tabular-nums text-slate-900">
                    {reconPreviewQuery.data.counts.excluded}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Versioned Final Admission Datasets &amp; Exam Hand-Off</CardTitle></CardHeader>
            <CardContent>
              {(datasetsQuery.data || []).length === 0 ? (
                <p className="text-sm text-foreground-muted">No final dataset snapshots generated yet.</p>
              ) : (
                <div className="space-y-3">
                  {(datasetsQuery.data || []).map((ds) => (
                    <div key={ds.publicId} className="rounded-md border border-border p-3 text-sm space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono font-semibold text-primary">
                            {ds.datasetCode} (v{ds.versionNumber})
                          </p>
                          <p className="text-xs text-foreground-muted">
                            Exam-Ready: {ds.includedCount} · Held: {ds.heldCount} · Excluded: {ds.excludedCount}
                            {ds.approvalReference ? ` · Ref: ${ds.approvalReference}` : ''}
                          </p>
                        </div>
                        <Badge
                          variant={
                            ds.status === 'LOCKED'
                              ? 'success'
                              : ds.status === 'APPROVED'
                                ? 'accent'
                                : 'warning'
                          }
                        >
                          {ds.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {canApproveLock && ds.status === 'DRAFT_SNAPSHOT' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              const ref = window.prompt('Enter University Approval Order Reference:', 'KU/ACAD/FINAL/2026/01');
                              if (ref) approveDatasetMutation.mutate({ id: ds.publicId, ref });
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve Dataset
                          </Button>
                        )}
                        {canApproveLock && ds.status === 'APPROVED' && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              const ref = window.prompt('Confirm Final Lock Order Reference:', ds.approvalReference || 'KU/ACAD/LOCK/2026/01');
                              if (ref) lockDatasetMutation.mutate({ id: ds.publicId, ref });
                            }}
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Lock Permanently
                          </Button>
                        )}
                        {canExportExam && ds.status === 'LOCKED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => exportExamDataset(ds.publicId, ds.datasetCode)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            Export Exam-Ready JSON (Idempotent)
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
