import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  History,
  Landmark,
  MapPin,
  Printer,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { allotmentApi } from '../api/allotment.api';
import { admissionConfirmationApi } from '@/features/admission-confirmation/api/admission-confirmation.api';
import { sectionAdminApi } from '@/features/section-admin/api/section-admin.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';

const OVERALL_STATUS_META: Record<
  string,
  {
    title: string;
    description: string;
    tone: 'emerald' | 'amber' | 'sky' | 'danger' | 'slate';
    badgeVariant: 'success' | 'warning' | 'accent' | 'danger' | 'default';
  }
> = {
  ADMISSION_CONFIRMED: {
    title: 'Admission Confirmed — Permanently Joined',
    description:
      'Congratulations! Your allotted college has completed document verification and marked your admission as Permanently Joined.',
    tone: 'emerald',
    badgeVariant: 'success',
  },
  TEMPORARILY_JOINED: {
    title: 'Temporarily Joined (Provisional Admission)',
    description:
      'Your allotted college has recorded your Temporary Joining. Complete any pending conditions or remaining document requirements to convert to Permanent Joining.',
    tone: 'amber',
    badgeVariant: 'warning',
  },
  AWAITING_JOINING: {
    title: 'Documents Verified — Ready for College Joining',
    description:
      'Your original documents have been verified by the college. The college will now record your Temporary or Permanent Joining.',
    tone: 'sky',
    badgeVariant: 'accent',
  },
  DEFECT_MEMO_ISSUED: {
    title: 'Action Required — Document Defect Memo Issued',
    description:
      'The college has raised a defect memo during document verification. Please review the details below and submit the required corrective documents.',
    tone: 'danger',
    badgeVariant: 'danger',
  },
  DOCUMENT_VERIFICATION_PENDING: {
    title: 'Reported at College — Document Verification Pending',
    description:
      'Your physical reporting has been recorded by the college. Original document verification is currently in progress.',
    tone: 'sky',
    badgeVariant: 'accent',
  },
  AWAITING_COLLEGE_REPORTING: {
    title: 'University Fee Paid — Report to Allotted College',
    description:
      'Your university admission fee is verified. Please report to your allotted college in person with your original certificates and allotment memo.',
    tone: 'sky',
    badgeVariant: 'accent',
  },
  AWAITING_PAYMENT: {
    title: 'University Admission Fee Payment Pending',
    description:
      'Please assess and pay the university admission fee below before reporting to your allotted college for joining.',
    tone: 'amber',
    badgeVariant: 'warning',
  },
  PAYMENT_PENDING: {
    title: 'University Admission Fee Payment In Progress',
    description:
      'Your university admission fee payment is pending confirmation. Complete payment below to proceed.',
    tone: 'amber',
    badgeVariant: 'warning',
  },
  AWAITING_STUDENT_ACCEPTANCE: {
    title: 'Seat Allotted — Complete Fee Payment & College Reporting',
    description:
      'Your seat has been officially allotted. Pay the university admission fee below and report to your allotted college.',
    tone: 'slate',
    badgeVariant: 'default',
  },
  REJECTED: {
    title: 'Admission Rejected During Verification',
    description:
      'Your documents or eligibility were rejected during college verification. Check the college remarks below or contact the college office.',
    tone: 'danger',
    badgeVariant: 'danger',
  },
  CANCELLED: {
    title: 'Allotment / Joining Cancelled',
    description:
      'This allotment or joining has been cancelled.',
    tone: 'danger',
    badgeVariant: 'danger',
  },
  EXPIRED: {
    title: 'Allotment Expired',
    description:
      'The deadline for this allotment round has expired.',
    tone: 'danger',
    badgeVariant: 'danger',
  },
};

function formatStatusLabel(code?: string | null) {
  if (!code) return 'Not Started';
  return code
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StudentAllotmentPage() {
  const queryClient = useQueryClient();
  const allotmentsQuery = useQuery({
    queryKey: ['student', 'my-allotments'],
    queryFn: allotmentApi.getStudentMyAllotments,
  });

  const allotments = allotmentsQuery.data || [];
  const currentAllotment =
    allotments.find((a) => a.isCurrent) || allotments[0] || null;

  const isTrialAllotment = Boolean(
    currentAllotment &&
      (currentAllotment.isTrial ||
        currentAllotment.roundType === 'TRIAL' ||
        (currentAllotment.roundName || '').toLowerCase().includes('trial') ||
        (currentAllotment.roundCode || '').toLowerCase().includes('trial')),
  );
  const isCancelledForNonJoining = Boolean(
    currentAllotment &&
      !isTrialAllotment &&
      (currentAllotment.isCancelledForNonJoining ||
        currentAllotment.status === 'CANCELLED'),
  );
  const currentAllotmentName =
    currentAllotment?.roundName ||
    currentAllotment?.roundCode ||
    (isTrialAllotment ? 'Trial Allotment' : 'Official Allotment');

  const confirmationQuery = useQuery({
    queryKey: ['student', 'my-allotment-confirmation'],
    queryFn: admissionConfirmationApi.getStudentConfirmation,
    enabled: Boolean(
      currentAllotment && !isTrialAllotment && !isCancelledForNonJoining,
    ),
    retry: false,
  });

  // Read-only: show if Admin/Section has added/approved a Reconsider Memo for next allotment
  const reconsiderRequestsQuery = useQuery({
    queryKey: ['student', 'my-reconsider-requests'],
    queryFn: sectionAdminApi.listStudentReconsiderRequests,
    retry: false,
  });

  const [showPayPanel, setShowPayPanel] = React.useState(false);
  const [paymentMethod, setPaymentMethod] = React.useState<
    'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD'
  >('UPI');
  const [upiIdInput, setUpiIdInput] = React.useState('student@sbi');
  const [netBankingBank, setNetBankingBank] = React.useState(
    'State Bank of India (SBI)',
  );
  const [cardLast4Input, setCardLast4Input] = React.useState('4242');

  const markInterestedMutation = useMutation({
    mutationFn: () =>
      admissionConfirmationApi.markStudentInterested(
        'Student marked interested to join the allotted college.',
      ),
    onSuccess: () => {
      toast.success(
        'Your interest to join has been shared with the allotted college.',
      );
      queryClient.invalidateQueries({
        queryKey: ['student', 'my-allotment-confirmation'],
      });
      queryClient.invalidateQueries({
        queryKey: ['student', 'my-allotments'],
      });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const assessFeeMutation = useMutation({
    mutationFn: () => admissionConfirmationApi.assessStudentFee(),
    onSuccess: () => {
      toast.success(
        'University admission fee assessed. Complete payment below.',
      );
      setShowPayPanel(true);
      queryClient.invalidateQueries({
        queryKey: ['student', 'my-allotment-confirmation'],
      });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const dummyPayMutation = useMutation({
    mutationFn: () => {
      let detail = '';
      if (paymentMethod === 'UPI') {
        detail = upiIdInput.trim() || 'student@sbi';
      } else if (paymentMethod === 'NET_BANKING') {
        detail = netBankingBank;
      } else {
        const digits = cardLast4Input.replace(/\D/g, '').slice(-4) || '4242';
        detail = `XXXX-XXXX-XXXX-${digits}`;
      }
      return admissionConfirmationApi.completeDummyUniversityPayment({
        paymentMethod,
        paymentChannelDetail: detail,
      });
    },
    onSuccess: (res) => {
      toast.success(
        `University admission fee paid! Receipt ${res.receiptNumber || ''} generated.`,
      );
      setShowPayPanel(false);
      queryClient.invalidateQueries({
        queryKey: ['student', 'my-allotment-confirmation'],
      });
      queryClient.invalidateQueries({
        queryKey: ['student', 'my-allotments'],
      });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const confirmation = confirmationQuery.data;
  const isInterested = confirmation?.responseStatus === 'ACCEPTED';
  const currentAssessment =
    (confirmation?.feeAssessments || []).find((a) => a.isCurrent) ||
    confirmation?.feeAssessments?.[0] ||
    null;
  const verifiedPaymentTx =
    (confirmation?.transactions || []).find(
      (t) => t.internalStatus === 'SUCCESS' && t.serverVerified,
    ) || null;
  const isFeePaid =
    confirmation?.paymentStatus === 'SUCCESS' ||
    confirmation?.paymentStatus === 'NOT_REQUIRED' ||
    Boolean(verifiedPaymentTx);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#124559] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#0F8B8D]/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <Award className="h-3.5 w-3.5" />
              {currentAllotment
                ? `${currentAllotmentName}${
                    isTrialAllotment
                      ? ' (Indicative Preview Only)'
                      : isCancelledForNonJoining
                        ? ' (Cancelled — Not Joined)'
                        : ''
                  }`
                : 'Seat Allotment & Fee Confirmation'}
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              My Allotment Details
            </h1>
            <p className="max-w-xl text-xs text-slate-200/85 sm:text-sm">
              {isTrialAllotment
                ? 'You are viewing a Trial Allotment preview. This is indicative only and does not guarantee a confirmed seat.'
                : isCancelledForNonJoining
                  ? 'Your previous allotment chance was cancelled because you did not join in time. Apply for Reconsider Request to be considered in upcoming rounds.'
                  : 'View your published seat allotment, confirm willingness to join, and complete university admission fee payment.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {currentAllotment && !isTrialAllotment && !isCancelledForNonJoining && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                className="bg-white text-primary hover:bg-slate-100"
              >
                <Printer className="h-4 w-4" />
                Print Memo
              </Button>
            )}
            <Link to={ROUTE_PATHS.STUDENT_HOME}>
              <Button
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {allotmentsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : !currentAllotment ? (
        <Card className="rounded-2xl border-slate-200/80 shadow-sm">
          <CardContent className="p-8">
            <EmptyState
              icon={<Award className="h-5 w-5" />}
              title="No official allotment published yet"
              description="Your seat allotment details will appear here once the university publishes an official allotment round."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Special Unmistakable Trial Allotment Notice */}
          {isTrialAllotment && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-amber-950 shadow-sm sm:p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-amber-950 sm:text-base">
                    {currentAllotmentName} — Indicative Preview Only (Not a Final Seat)
                  </h2>
                  <Badge variant="warning">TRIAL ALLOTMENT</Badge>
                </div>
                <p className="text-xs leading-relaxed text-amber-900 sm:text-sm">
                  This is <strong>ONLY a Trial Allotment</strong> published to
                  help you understand your possible college &amp; course based on
                  current ranks and options.{' '}
                  <strong>
                    It is NOT a confirmed admission. Do NOT pay admission fees or
                    report to the college based on this Trial Allotment.
                  </strong>{' '}
                  Your official seat will be published in the First / Official
                  Allotment round.
                </p>
              </div>
            </div>
          )}

          {/* Cancelled Allotment Due to Non-Joining Banner */}
          {isCancelledForNonJoining && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-950 shadow-sm sm:flex-row sm:items-center sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wide text-red-950 sm:text-base">
                      Allotment Validity Completed — You Can Apply for Reconsider
                    </h2>
                    <Badge variant="danger">VALIDITY COMPLETED · CANCELLED</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-red-900 sm:text-sm">
                    Your <strong>{currentAllotmentName}</strong> seat (
                    <strong>{currentAllotment.collegeName || 'College'}</strong> —{' '}
                    <strong>{currentAllotment.courseName || 'Course'}</strong>)
                    was valid only until the next allotment was published.
                    Because you did not join in time, its{' '}
                    <strong>validity is completed and cancelled</strong>, and
                    you were skipped in the next allotment round.{' '}
                    <strong>
                      Your only option now is to pay the Correction Fee and
                      apply for a Reconsider Request.
                    </strong>
                  </p>
                </div>
              </div>
              <Link to={ROUTE_PATHS.STUDENT_CORRECTIONS} className="shrink-0">
                <Button
                  size="sm"
                  className="w-full rounded-xl bg-red-600 text-white hover:bg-red-700 sm:w-auto"
                >
                  Apply Reconsider Request
                </Button>
              </Link>
            </div>
          )}

          {/* Highlighted Current Allotment */}
          <Card
            className={`overflow-hidden rounded-2xl shadow-md ${
              isTrialAllotment
                ? 'border-amber-300/90 shadow-amber-950/5'
                : isCancelledForNonJoining
                  ? 'border-red-300/90 shadow-red-950/5'
                  : 'border-emerald-200/80 shadow-emerald-950/5'
            }`}
          >
            <div
              className={`px-5 py-4 text-white sm:px-6 ${
                isTrialAllotment
                  ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700'
                  : isCancelledForNonJoining
                    ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700'
                    : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-[#0F8B8D]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                    {isTrialAllotment || isCancelledForNonJoining ? (
                      <AlertTriangle className="h-6 w-6 text-white" />
                    ) : (
                      <CheckCircle2 className="h-6 w-6 text-white" />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                      {isTrialAllotment
                        ? 'Trial Allotment (Indicative Preview — Not Final)'
                        : isCancelledForNonJoining
                          ? 'Previous Allotment Cancelled (Not Joined)'
                          : 'Official Published Allotment'}
                    </p>
                    <h2 className="text-base font-bold tracking-tight sm:text-lg">
                      {currentAllotmentName}
                    </h2>
                    <p className="text-xs text-white/90">
                      Application {currentAllotment.applicationNumber}
                      {currentAllotment.roundCode
                        ? ` · Round Code: ${currentAllotment.roundCode}`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {isTrialAllotment && (
                    <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-800 shadow-xs">
                      TRIAL ONLY
                    </span>
                  )}
                  {isCancelledForNonJoining && (
                    <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-700 shadow-xs">
                      CHANCE CANCELLED
                    </span>
                  )}
                  <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/30">
                    {currentAllotment.status}
                  </span>
                </div>
              </div>
            </div>

            <CardContent
              className={`space-y-4 p-4 sm:p-6 ${
                isTrialAllotment
                  ? 'bg-amber-50/30'
                  : isCancelledForNonJoining
                    ? 'bg-red-50/30'
                    : 'bg-emerald-50/30'
              }`}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    <Award className="h-3.5 w-3.5 text-amber-600" />
                    Allotment Name
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-foreground">
                      {currentAllotmentName}
                    </p>
                    {isTrialAllotment && (
                      <Badge variant="warning">Trial Preview</Badge>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    <Building2 className="h-3.5 w-3.5 text-teal-600" />
                    Allotted College
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {currentAllotment.collegeName || '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    <GraduationCap className="h-3.5 w-3.5 text-primary" />
                    Allotted Programme
                  </p>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {currentAllotment.courseName || '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Option Priority
                  </p>
                  <p className="mt-1 text-sm font-bold tabular-nums text-foreground">
                    {currentAllotment.allottedPriority
                      ? `Option #${currentAllotment.allottedPriority}`
                      : '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Allotted Category &amp; Seat Type
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant="accent">
                      {currentAllotment.categoryCode || 'GENERAL'}
                    </Badge>
                    {currentAllotment.seatType && (
                      <Badge variant="default">{currentAllotment.seatType}</Badge>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Rank Used
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-primary">
                    {currentAllotment.rankUsed
                      ? `#${currentAllotment.rankUsed}`
                      : '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Allotted At
                  </p>
                  <p className="mt-1 text-sm tabular-nums text-foreground">
                    {currentAllotment.allottedAt
                      ? formatDateTimeIST(currentAllotment.allottedAt)
                      : '—'}
                  </p>
                </div>
              </div>

              {/* Willingness Strip (Official Active Allotment Only) */}
              {!isTrialAllotment && !isCancelledForNonJoining && (
              <div className="flex flex-col gap-3 rounded-xl border border-emerald-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      Willingness / Interest to Join (Optional)
                    </p>
                    {isInterested ? (
                      <Badge variant="success">Interested to Join</Badge>
                    ) : (
                      <Badge variant="default">Not Marked Yet</Badge>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-foreground-muted">
                    {isInterested
                      ? `Your interest has been recorded${confirmationQuery.data?.acceptanceReference ? ` (${confirmationQuery.data.acceptanceReference})` : ''} and is visible to the college. Please report to the college with your original documents for temporary or permanent joining.`
                      : 'Optional: Let the allotted college know you intend to join. You can still report directly to the college for temporary or permanent joining even without marking this.'}
                  </p>
                </div>
                {!isInterested && (
                  <Button
                    size="sm"
                    className="shrink-0 rounded-lg"
                    onClick={() => markInterestedMutation.mutate()}
                    disabled={markInterestedMutation.isPending}
                  >
                    <HeartHandshake className="h-4 w-4" />
                    {markInterestedMutation.isPending
                      ? 'Submitting...'
                      : 'Mark Interested to Join'}
                  </Button>
                )}
              </div>
              )}
            </CardContent>
          </Card>

          {/* Admission & College Joining Status (Official Active Allotment Only) */}
          {!isTrialAllotment && !isCancelledForNonJoining && confirmation && (() => {
            const overallMeta = OVERALL_STATUS_META[confirmation.overallStatus] || {
              title: formatStatusLabel(confirmation.overallStatus),
              description:
                'Track your real-time admission confirmation, document verification, and joining status as updated by your allotted college.',
              tone: 'slate' as const,
              badgeVariant: 'default' as const,
            };

            const toneClasses = {
              emerald: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
              amber: 'border-amber-200 bg-amber-50/70 text-amber-950',
              sky: 'border-sky-200 bg-sky-50/70 text-sky-950',
              danger: 'border-red-200 bg-red-50/70 text-red-950',
              slate: 'border-slate-200 bg-slate-50/80 text-slate-900',
            }[overallMeta.tone];

            const joiningEvents = [...(confirmation.joiningEvents || [])].sort(
              (a, b) =>
                new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
            );
            const docVerifications = confirmation.documentVerifications || [];
            const defectMemos = confirmation.defectMemos || [];
            const isReported = confirmation.reportingStatus === 'REPORTED';
            const isDocsVerified =
              confirmation.documentVerificationStatus === 'VERIFIED';
            const isDocsDefect =
              confirmation.documentVerificationStatus === 'DEFECT_ISSUED' ||
              confirmation.documentVerificationStatus === 'REJECTED';
            const isPermJoined =
              confirmation.joiningStatus === 'PERMANENTLY_JOINED';
            const isTempJoined =
              confirmation.joiningStatus === 'TEMPORARILY_JOINED';
            const isJoiningCancelled =
              confirmation.joiningStatus === 'JOINING_CANCELLED';

            const steps = [
              {
                label: 'University Fee',
                statusText: isFeePaid
                  ? 'Verified & Paid'
                  : formatStatusLabel(confirmation.paymentStatus),
                state: isFeePaid ? 'done' : 'pending',
                icon: CreditCard,
                detail: verifiedPaymentTx?.receipt?.receiptNumber
                  ? `Receipt: ${verifiedPaymentTx.receipt.receiptNumber}`
                  : 'Complete SBI e-Pay fee',
              },
              {
                label: 'College Reporting',
                statusText: isReported
                  ? 'Reported'
                  : formatStatusLabel(confirmation.reportingStatus),
                state: isReported ? 'done' : 'pending',
                icon: MapPin,
                detail: confirmation.reportedAt
                  ? formatDateTimeIST(confirmation.reportedAt)
                  : 'Not yet marked by college',
              },
              {
                label: 'Document Verification',
                statusText: formatStatusLabel(
                  confirmation.documentVerificationStatus,
                ),
                state: isDocsVerified
                  ? 'done'
                  : isDocsDefect
                    ? 'alert'
                    : 'pending',
                icon: FileCheck2,
                detail:
                  docVerifications.length > 0
                    ? `${docVerifications.filter((d) => d.verificationStatus === 'VERIFIED').length}/${docVerifications.length} document(s) verified`
                    : 'Awaiting college verification',
              },
              {
                label: 'College Joining',
                statusText: isPermJoined
                  ? 'Permanently Joined'
                  : isTempJoined
                    ? 'Temporarily Joined'
                    : isJoiningCancelled
                      ? 'Joining Cancelled'
                      : 'Not Joined Yet',
                state: isPermJoined
                  ? 'done'
                  : isTempJoined
                    ? 'warning'
                    : isJoiningCancelled
                      ? 'alert'
                      : 'pending',
                icon: UserCheck,
                detail: joiningEvents[0]?.recordedAt
                  ? formatDateTimeIST(joiningEvents[0].recordedAt)
                  : 'Marked by allotted college',
              },
            ] as const;

            return (
              <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
                <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-white shadow-sm">
                        <ClipboardCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold sm:text-lg">
                          Admission &amp; College Joining Status
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-xs">
                          Live admission progress based on fee payment and
                          records marked by your allotted college.
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant={overallMeta.badgeVariant}>
                      {formatStatusLabel(confirmation.overallStatus)}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 p-4 sm:p-5">
                  {/* Overall Admission Status Banner */}
                  <div
                    className={`flex items-start gap-3 rounded-xl border p-4 ${toneClasses}`}
                  >
                    {overallMeta.tone === 'emerald' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    ) : overallMeta.tone === 'danger' ? (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    ) : (
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    )}
                    <div className="space-y-1">
                      <p className="text-sm font-bold">{overallMeta.title}</p>
                      <p className="text-xs leading-relaxed opacity-90">
                        {overallMeta.description}
                      </p>
                    </div>
                  </div>

                  {/* 4-Stage Admission Progress Grid */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {steps.map((st) => {
                      const Icon = st.icon;
                      const cardStyle =
                        st.state === 'done'
                          ? 'border-emerald-200/90 bg-emerald-50/40'
                          : st.state === 'warning'
                            ? 'border-amber-200/90 bg-amber-50/40'
                            : st.state === 'alert'
                              ? 'border-red-200/90 bg-red-50/40'
                              : 'border-slate-200/80 bg-slate-50/50';
                      const iconStyle =
                        st.state === 'done'
                          ? 'bg-emerald-600 text-white'
                          : st.state === 'warning'
                            ? 'bg-amber-500 text-white'
                            : st.state === 'alert'
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-200 text-slate-600';
                      return (
                        <div
                          key={st.label}
                          className={`rounded-xl border p-3.5 transition ${cardStyle}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              {st.label}
                            </span>
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconStyle}`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-bold text-foreground">
                            {st.statusText}
                          </p>
                          <p className="mt-0.5 text-[11px] text-foreground-muted">
                            {st.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* College Reporting Remarks (if any) */}
                  {isReported && confirmation.reportingRemarks && (
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs">
                      <span className="font-semibold text-foreground">
                        College Reporting Note:{' '}
                      </span>
                      <span className="text-slate-700">
                        {confirmation.reportingRemarks}
                      </span>
                    </div>
                  )}

                  {/* Joining Events Marked by College */}
                  {joiningEvents.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Joining Records Marked by College
                      </h3>
                      <div className="space-y-2">
                        {joiningEvents.map((ev) => (
                          <div
                            key={ev.publicId}
                            className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant={
                                    ev.joiningType === 'PERMANENT_JOINING' ||
                                    ev.joiningType === 'CONVERTED_TO_PERMANENT'
                                      ? 'success'
                                      : ev.joiningType === 'TEMPORARY_JOINING'
                                        ? 'warning'
                                        : 'danger'
                                  }
                                >
                                  {formatStatusLabel(ev.joiningType)}
                                </Badge>
                                <span className="text-xs tabular-nums text-foreground-muted">
                                  {formatDateTimeIST(ev.recordedAt)}
                                </span>
                              </div>
                              {ev.remarks && (
                                <p className="text-xs text-slate-700">
                                  <span className="font-medium text-foreground">
                                    Remarks:{' '}
                                  </span>
                                  {ev.remarks}
                                </p>
                              )}
                              {ev.pendingConditions && (
                                <p className="text-xs text-amber-800">
                                  <span className="font-medium">
                                    Pending Conditions:{' '}
                                  </span>
                                  {ev.pendingConditions}
                                </p>
                              )}
                            </div>
                            {ev.provisionalDeadline && (
                              <div className="shrink-0 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                                Deadline:{' '}
                                <strong className="tabular-nums">
                                  {formatDateTimeIST(ev.provisionalDeadline)}
                                </strong>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Document Verification Details Marked by College */}
                  {docVerifications.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        College Document Verification Details
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {docVerifications.map((doc) => (
                          <div
                            key={doc.publicId}
                            className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground">
                                {doc.documentName}
                              </p>
                              <p className="mt-0.5 text-[11px] text-foreground-muted">
                                {doc.originalInspected
                                  ? 'Original inspected'
                                  : 'Original not inspected'}
                                {doc.verifiedAt
                                  ? ` · ${formatDateTimeIST(doc.verifiedAt)}`
                                  : ''}
                              </p>
                              {doc.remarks && (
                                <p className="mt-1 text-[11px] text-slate-600">
                                  {doc.remarks}
                                </p>
                              )}
                            </div>
                            <Badge
                              variant={
                                doc.verificationStatus === 'VERIFIED'
                                  ? 'success'
                                  : doc.verificationStatus === 'DEFECTIVE' ||
                                      doc.verificationStatus === 'REJECTED'
                                    ? 'danger'
                                    : 'warning'
                              }
                            >
                              {formatStatusLabel(doc.verificationStatus)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Defect Memos Issued by College */}
                  {defectMemos.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-red-600">
                        Defect Memos Issued by College ({defectMemos.length})
                      </h3>
                      <div className="space-y-2">
                        {defectMemos.map((memo) => (
                          <div
                            key={memo.publicId}
                            className={`rounded-xl border p-3.5 text-xs ${
                              memo.status === 'RESOLVED'
                                ? 'border-emerald-200 bg-emerald-50/50'
                                : 'border-red-200 bg-red-50/60'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-foreground">
                                {memo.memoReference} · {memo.documentCode}
                              </span>
                              <Badge
                                variant={
                                  memo.status === 'RESOLVED'
                                    ? 'success'
                                    : 'danger'
                                }
                              >
                                {formatStatusLabel(memo.status)}
                              </Badge>
                            </div>
                            <p className="mt-1.5 text-slate-800">
                              <span className="font-semibold">Reason: </span>
                              {memo.defectReason}
                            </p>
                            <p className="mt-1 text-slate-700">
                              <span className="font-semibold">
                                Required Action:{' '}
                              </span>
                              {memo.requiredCorrectiveAction}
                            </p>
                            {memo.resolutionRemarks && (
                              <p className="mt-1 text-emerald-800">
                                <span className="font-semibold">
                                  Resolution:{' '}
                                </span>
                                {memo.resolutionRemarks}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })()}

          {/* University Admission Fee Assessment & SBI e-Pay (Official Active Allotment Only) */}
          {!isTrialAllotment && !isCancelledForNonJoining && (
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-white shadow-sm">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold sm:text-lg">
                      University Admission Fee Payment (SBI e-Pay)
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs leading-relaxed">
                      Complete your university admission fee payment before college
                      temporary or permanent joining. Temporary Dummy Mode
                      processes payment right here without redirecting to external
                      apps.
                    </CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="accent">SBI e-Pay · TEMP DUMMY MODE</Badge>
                  <Badge variant={isFeePaid ? 'success' : 'warning'}>
                    {isFeePaid
                      ? 'PAID'
                      : (confirmation?.paymentStatus || 'NOT_STARTED').replace(
                          /_/g,
                          ' ',
                        )}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-4 sm:p-5">
              {isFeePaid ? (
                <div className="space-y-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-emerald-950">
                          University Admission Fee Verified &amp; Paid
                        </p>
                        <p className="text-xs text-emerald-800">
                          Your payment is verified. You can now report to your
                          allotted college for document verification and joining.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg bg-white print:hidden"
                      onClick={() => window.print()}
                    >
                      <Printer className="h-4 w-4" />
                      Print Receipt
                    </Button>
                  </div>

                  {verifiedPaymentTx && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200/80 bg-white p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Receipt Number
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {verifiedPaymentTx.receipt?.receiptNumber || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Merchant Order No.
                        </p>
                        <p className="mt-0.5 font-mono font-medium text-foreground">
                          {verifiedPaymentTx.merchantOrderNo}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          SBI Bank Reference
                        </p>
                        <p className="mt-0.5 font-mono font-medium text-foreground">
                          {verifiedPaymentTx.sbiTransactionRef || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Amount Paid
                        </p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums text-primary">
                          ₹{Number(verifiedPaymentTx.requestedAmountInr).toFixed(2)}{' '}
                          {verifiedPaymentTx.currency}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Payment Mode
                        </p>
                        <p className="mt-0.5 font-medium text-foreground">
                          {verifiedPaymentTx.receipt?.receiptSnapshot
                            ?.paymentMethod || 'SBI e-Pay'}{' '}
                          {verifiedPaymentTx.receipt?.receiptSnapshot
                            ?.paymentChannelDetail
                            ? `(${verifiedPaymentTx.receipt.receiptSnapshot.paymentChannelDetail})`
                            : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Verified At
                        </p>
                        <p className="mt-0.5 tabular-nums text-foreground">
                          {verifiedPaymentTx.verifiedAt
                            ? formatDateTimeIST(verifiedPaymentTx.verifiedAt)
                            : '—'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : !currentAssessment && !showPayPanel ? (
                <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      University Admission Fee Pending
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      Click below to assess your university admission fee and
                      complete payment via SBI e-Pay (Temp Dummy Mode).
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="w-full rounded-lg sm:w-auto"
                    loading={assessFeeMutation.isPending}
                    onClick={() => assessFeeMutation.mutate()}
                  >
                    <CreditCard className="h-4 w-4" />
                    Assess &amp; Pay University Fee (SBI e-Pay)
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Fee Breakdown */}
                  {currentAssessment && (
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Assessed University Fee Breakdown
                        </span>
                        <span className="rounded-lg bg-primary/10 px-3 py-1 text-sm font-bold tabular-nums text-primary">
                          Payable: ₹
                          {Number(currentAssessment.netPayableInr).toFixed(2)}{' '}
                          {currentAssessment.currency}
                        </span>
                      </div>
                      <ul className="divide-y divide-slate-200/70 text-xs">
                        {(currentAssessment.componentBreakdown || []).map(
                          (c, idx) => (
                            <li
                              key={`${c.componentCode}-${idx}`}
                              className="flex items-center justify-between py-2"
                            >
                              <span className="text-slate-700">
                                {c.componentName}
                              </span>
                              <span className="font-semibold tabular-nums text-foreground">
                                ₹{Number(c.amountInr).toFixed(2)}
                              </span>
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}

                  {/* Payment Method Selector (Dummy Mode — No External Redirect) */}
                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Choose Payment Method (Simulated SBI e-Pay — No External App)
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(
                        [
                          {
                            id: 'UPI' as const,
                            label: 'UPI',
                            sub: 'GPay / PhonePe / BHIM',
                            icon: Smartphone,
                          },
                          {
                            id: 'NET_BANKING' as const,
                            label: 'Net Banking',
                            sub: 'SBI & Major Banks',
                            icon: Landmark,
                          },
                          {
                            id: 'DEBIT_CARD' as const,
                            label: 'Debit Card',
                            sub: 'RuPay / Visa / Master',
                            icon: CreditCard,
                          },
                          {
                            id: 'CREDIT_CARD' as const,
                            label: 'Credit Card',
                            sub: 'Visa / Mastercard',
                            icon: CreditCard,
                          },
                        ] as const
                      ).map((m) => {
                        const Icon = m.icon;
                        const active = paymentMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMethod(m.id)}
                            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-primary bg-primary/5 shadow-xs ring-1 ring-primary'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div
                              className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                                active
                                  ? 'bg-primary text-white'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                              {m.label}
                            </span>
                            <span className="text-[11px] text-foreground-muted">
                              {m.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Method-specific dummy details */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    {paymentMethod === 'UPI' && (
                      <div className="space-y-2.5">
                        <Input
                          label="UPI ID (Dummy / Test)"
                          placeholder="student@sbi"
                          value={upiIdInput}
                          onChange={(e) => setUpiIdInput(e.target.value)}
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'student@sbi',
                            'student@okaxis',
                            'student@ybl',
                            'student@paytm',
                          ].map((sample) => (
                            <button
                              key={sample}
                              type="button"
                              onClick={() => setUpiIdInput(sample)}
                              className="rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] text-slate-600 transition hover:border-primary hover:text-primary"
                            >
                              {sample}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'NET_BANKING' && (
                      <Select
                        label="Select Bank (SBI e-Pay)"
                        value={netBankingBank}
                        onChange={(e) => setNetBankingBank(e.target.value)}
                      >
                        <option value="State Bank of India (SBI)">
                          State Bank of India (SBI)
                        </option>
                        <option value="Federal Bank">Federal Bank</option>
                        <option value="Canara Bank">Canara Bank</option>
                        <option value="South Indian Bank">
                          South Indian Bank
                        </option>
                        <option value="HDFC Bank">HDFC Bank</option>
                        <option value="ICICI Bank">ICICI Bank</option>
                      </Select>
                    )}

                    {(paymentMethod === 'DEBIT_CARD' ||
                      paymentMethod === 'CREDIT_CARD') && (
                      <Input
                        label={`${
                          paymentMethod === 'DEBIT_CARD' ? 'Debit' : 'Credit'
                        } Card Last 4 Digits (Dummy Test)`}
                        maxLength={4}
                        placeholder="4242"
                        value={cardLast4Input}
                        onChange={(e) =>
                          setCardLast4Input(e.target.value.replace(/\D/g, ''))
                        }
                      />
                    )}
                  </div>

                  <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3.5 text-xs text-slate-700 sm:flex-row sm:items-center">
                    <span className="flex items-center gap-2 leading-relaxed">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                      Clicking Pay Now immediately records a verified SBI e-Pay
                      university fee receipt without redirecting to any external
                      app.
                    </span>
                    <Button
                      size="lg"
                      className="w-full shrink-0 rounded-xl sm:w-auto"
                      loading={dummyPayMutation.isPending}
                      onClick={() => dummyPayMutation.mutate()}
                    >
                      Pay ₹
                      {currentAssessment
                        ? Number(currentAssessment.netPayableInr).toFixed(2)
                        : '0.00'}{' '}
                      Now
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* All Rounds History */}
          {allotments.length > 1 && (
            <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
                <CardTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                  <History className="h-4 w-4 text-primary" />
                  Allotment Round History ({allotments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                {/* Mobile Stacked Cards (< md) */}
                <div className="space-y-3 md:hidden">
                  {allotments.map((item) => (
                    <div
                      key={item.publicId}
                      className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-primary">
                            {item.roundName || item.roundCode}
                          </span>
                          {(item.isTrial ||
                            item.roundType === 'TRIAL' ||
                            (item.roundName || '')
                              .toLowerCase()
                              .includes('trial')) && (
                            <Badge variant="warning">TRIAL</Badge>
                          )}
                        </div>
                        <Badge variant={item.isCurrent ? 'success' : 'muted'}>
                          {item.status}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-foreground">
                        {item.courseName || '—'}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {item.collegeName || '—'}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                        <span>
                          Priority:{' '}
                          <strong className="tabular-nums text-foreground">
                            {item.allottedPriority
                              ? `#${item.allottedPriority}`
                              : '—'}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>
                          {item.categoryCode || 'GENERAL'} ·{' '}
                          {item.seatType || 'REGULAR'}
                        </span>
                        <span>·</span>
                        <span className="font-mono">
                          Rank {item.rankUsed ? `#${item.rankUsed}` : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= md) */}
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200/80 md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Round</th>
                        <th className="px-4 py-3">College &amp; Programme</th>
                        <th className="px-4 py-3">Priority</th>
                        <th className="px-4 py-3">Category / Seat</th>
                        <th className="px-4 py-3">Rank</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {allotments.map((item) => (
                        <tr
                          key={item.publicId}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-4 py-3.5 font-medium text-foreground">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{item.roundName || item.roundCode}</span>
                              {(item.isTrial ||
                                item.roundType === 'TRIAL' ||
                                (item.roundName || '')
                                  .toLowerCase()
                                  .includes('trial')) && (
                                <Badge variant="warning">TRIAL</Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-foreground">
                              {item.courseName || '—'}
                            </p>
                            <p className="text-xs text-foreground-muted">
                              {item.collegeName || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 font-medium tabular-nums">
                            {item.allottedPriority
                              ? `#${item.allottedPriority}`
                              : '—'}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            {item.categoryCode || 'GENERAL'} ·{' '}
                            {item.seatType || 'REGULAR'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-primary">
                            {item.rankUsed ? `#${item.rankUsed}` : '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge variant={item.isCurrent ? 'success' : 'muted'}>
                              {item.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Read-Only Reconsideration Status (Added & Verified by University Admin / Section) */}
      {(reconsiderRequestsQuery.data ?? []).length > 0 && (
        <Card className="border-emerald-200/90 bg-white shadow-sm">
          <CardHeader className="border-b border-emerald-100 bg-emerald-50/50">
            <CardTitle className="flex items-center gap-2 text-base text-slate-900">
              <HeartHandshake className="h-4 w-4 text-emerald-600" />
              Next Allotment Reconsideration Status
            </CardTitle>
            <CardDescription>
              Reconsideration memos recorded and verified by the University Admission Section.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 p-5">
            {(reconsiderRequestsQuery.data ?? []).map((req) => (
              <div
                key={req.publicId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-primary">
                    {req.memoNumber}
                  </span>
                  <Badge
                    variant={
                      req.status === 'ISSUED' || req.status === 'APPROVED'
                        ? 'success'
                        : req.status === 'REJECTED'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {req.status === 'ISSUED' || req.status === 'APPROVED'
                      ? 'Verified — Will Be Considered in Next Allotment'
                      : req.status === 'PENDING_APPROVAL'
                        ? 'Pending Section Verification'
                        : req.status}
                  </Badge>
                </div>
                <p className="text-slate-700">{req.reason}</p>
                {req.decisionRemarks && (
                  <p className="text-slate-600">
                    <strong>University Remarks:</strong> {req.decisionRemarks}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
