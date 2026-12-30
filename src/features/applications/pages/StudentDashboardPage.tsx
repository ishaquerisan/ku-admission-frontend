import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileText,
  ListOrdered,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { applicationsApi } from '../api/applications.api';
import { allotmentApi } from '@/features/allotment/api/allotment.api';
import { admissionConfirmationApi } from '@/features/admission-confirmation/api/admission-confirmation.api';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const windowsQuery = useQuery({
    queryKey: ['student', 'open-windows'],
    queryFn: applicationsApi.listOpenWindows,
  });

  const appsQuery = useQuery({
    queryKey: ['student', 'applications'],
    queryFn: applicationsApi.listOwnApplications,
  });

  const notifQuery = useQuery({
    queryKey: ['student', 'notifications'],
    queryFn: applicationsApi.listNotifications,
  });

  const allotmentsQuery = useQuery({
    queryKey: ['student', 'my-allotments'],
    queryFn: allotmentApi.getStudentMyAllotments,
    retry: false,
  });

  const confirmationQuery = useQuery({
    queryKey: ['student', 'my-allotment-confirmation'],
    queryFn: admissionConfirmationApi.getStudentConfirmation,
    retry: false,
  });

  const startAppMutation = useMutation({
    mutationFn: (payload: {
      academicYearPublicId: string;
      applicationRouteCode: string;
    }) => applicationsApi.createApplication(payload),
    onSuccess: (created) => {
      toast.success(`Application ${created.applicationNumber} created.`);
      queryClient.invalidateQueries({ queryKey: ['student', 'applications'] });
      navigate(`/student/applications/${created.publicId}`);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const apps = appsQuery.data || [];
  const openWindows = windowsQuery.data || [];
  const primaryApp = apps[0] || null;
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
    currentAllotment?.roundName || currentAllotment?.roundCode || null;
  const confirmation = confirmationQuery.data;

  const joiningStatusBadge = (() => {
    if (isCancelledForNonJoining) {
      return {
        label: 'Cancelled · Apply Reconsider',
        variant: 'danger' as const,
      };
    }
    if (isTrialAllotment) {
      return {
        label: `${currentAllotmentName || 'Trial Allotment'} (Preview)`,
        variant: 'warning' as const,
      };
    }
    if (!confirmation) {
      return currentAllotmentName
        ? { label: currentAllotmentName, variant: 'accent' as const }
        : null;
    }
    if (confirmation.joiningStatus === 'PERMANENTLY_JOINED') {
      return { label: 'Permanently Joined', variant: 'success' as const };
    }
    if (confirmation.joiningStatus === 'TEMPORARILY_JOINED') {
      return { label: 'Temporarily Joined', variant: 'warning' as const };
    }
    if (confirmation.joiningStatus === 'JOINING_CANCELLED') {
      return { label: 'Joining Cancelled', variant: 'danger' as const };
    }
    if (confirmation.documentVerificationStatus === 'DEFECT_ISSUED') {
      return { label: 'Defect Memo Issued', variant: 'danger' as const };
    }
    if (confirmation.documentVerificationStatus === 'VERIFIED') {
      return { label: 'Docs Verified', variant: 'accent' as const };
    }
    if (confirmation.reportingStatus === 'REPORTED') {
      return { label: 'Reported at College', variant: 'accent' as const };
    }
    if (
      confirmation.paymentStatus === 'SUCCESS' ||
      confirmation.paymentStatus === 'NOT_REQUIRED'
    ) {
      return { label: 'Fee Paid', variant: 'success' as const };
    }
    return { label: 'Seat Allotted', variant: 'default' as const };
  })();

  // Live 5-Stage Admission Journey Progress
  const isAppSubmitted = Boolean(
    primaryApp &&
      ['SUBMITTED', 'AWAITING_PAYMENT', 'COMPLETED'].includes(primaryApp.status),
  );
  const isAppFeePaid = Boolean(
    primaryApp &&
      (primaryApp.paymentStatus === 'PAID' || primaryApp.status === 'COMPLETED'),
  );
  const isAllotted = Boolean(confirmation);
  const isAdmFeePaid = Boolean(
    confirmation &&
      (confirmation.paymentStatus === 'SUCCESS' ||
        confirmation.paymentStatus === 'NOT_REQUIRED'),
  );
  const isJoined = Boolean(
    confirmation &&
      (confirmation.joiningStatus === 'PERMANENTLY_JOINED' ||
        confirmation.joiningStatus === 'TEMPORARILY_JOINED'),
  );

  const journeySteps = [
    {
      step: 1,
      label: 'Application',
      done: isAppSubmitted,
      active: Boolean(primaryApp) && !isAppSubmitted,
      to: primaryApp
        ? `/student/applications/${primaryApp.publicId}`
        : ROUTE_PATHS.STUDENT_HOME,
    },
    {
      step: 2,
      label: 'Fee & Options',
      done: isAppFeePaid,
      active: isAppSubmitted && !isAppFeePaid,
      to: ROUTE_PATHS.STUDENT_OPTIONS_INDEX,
    },
    {
      step: 3,
      label: 'Rank List',
      done: isAllotted,
      active: isAppFeePaid && !isAllotted,
      to: ROUTE_PATHS.STUDENT_RANK_LISTS,
    },
    {
      step: 4,
      label: 'Allotment & Fee',
      done: isAdmFeePaid,
      active: isAllotted && !isAdmFeePaid,
      to: ROUTE_PATHS.STUDENT_ALLOTMENT,
    },
    {
      step: 5,
      label: 'College Joining',
      done: isJoined,
      active: isAdmFeePaid && !isJoined,
      to: ROUTE_PATHS.STUDENT_ALLOTMENT,
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Compact Hero Banner + Live Journey Tracker */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0C1E30] via-[#15314B] to-[#0F6C74] p-5 text-white shadow-md sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-teal-300/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <Sparkles className="h-3 w-3" />
              Kannur University FYUGP Admissions
            </span>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Welcome back, {user?.fullName}
            </h1>
            <p className="max-w-xl text-xs text-slate-200/90 sm:text-sm">
              Track your admission progress, check index marks &amp; rank lists,
              confirm seat allotment, or submit correction &amp; refund requests.
            </p>
          </div>

          {primaryApp && (
            <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
              <span className="font-mono text-[11px] text-teal-200">
                {primaryApp.applicationNumber}
              </span>
              <Link to={`/student/applications/${primaryApp.publicId}`}>
                <Button
                  size="sm"
                  className="w-full rounded-xl bg-white font-semibold text-[#15314B] hover:bg-slate-100 sm:w-auto"
                >
                  {primaryApp.status === 'DRAFT' ||
                  primaryApp.status === 'READY_FOR_SUBMISSION'
                    ? 'Continue Application'
                    : 'Open Application'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* 5-Stage Admission Journey Bar */}
        <div className="relative mt-5 border-t border-white/12 pt-4">
          <div className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
            {journeySteps.map((s) => (
              <Link
                key={s.step}
                to={s.to}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs transition ${
                  s.done
                    ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/35 hover:bg-emerald-400/25'
                    : s.active
                      ? 'bg-white text-[#15314B] font-semibold shadow-xs'
                      : 'bg-white/8 text-slate-200/80 ring-1 ring-white/10 hover:bg-white/15'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    s.done
                      ? 'bg-emerald-400 text-[#0C1E30]'
                      : s.active
                        ? 'bg-[#15314B] text-white'
                        : 'bg-white/15 text-white'
                  }`}
                >
                  {s.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.step}
                </span>
                <span className="truncate font-medium">{s.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live Allotment Status Card (Click anywhere to open Allotment section) */}
      <Link
        to={ROUTE_PATHS.STUDENT_ALLOTMENT}
        className={`group block overflow-hidden rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
          isCancelledForNonJoining
            ? 'border-red-300 bg-gradient-to-r from-red-50 via-rose-50/60 to-white hover:border-red-400'
            : isTrialAllotment
              ? 'border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white hover:border-amber-400'
              : currentAllotment
                ? 'border-emerald-200 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-white hover:border-emerald-400'
                : 'border-slate-200/80 bg-white hover:border-primary/40'
        }`}
      >
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-xs ${
                isCancelledForNonJoining
                  ? 'bg-gradient-to-br from-red-600 to-rose-600'
                  : isTrialAllotment
                    ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                    : currentAllotment
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-600'
                      : 'bg-gradient-to-br from-slate-500 to-slate-600'
              }`}
            >
              {isTrialAllotment || isCancelledForNonJoining ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <Award className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Allotment Status
                </p>
                {allotmentsQuery.isLoading ? (
                  <Badge variant="muted">Checking...</Badge>
                ) : isCancelledForNonJoining ? (
                  <Badge variant="danger">
                    {currentAllotmentName} · Cancelled (Not Joined)
                  </Badge>
                ) : isTrialAllotment ? (
                  <Badge variant="warning">
                    {currentAllotmentName || 'Trial Allotment'} · Preview Only
                  </Badge>
                ) : currentAllotment ? (
                  <>
                    <Badge variant="success">{currentAllotmentName}</Badge>
                    {joiningStatusBadge && (
                      <Badge variant={joiningStatusBadge.variant}>
                        {joiningStatusBadge.label}
                      </Badge>
                    )}
                  </>
                ) : (
                  <Badge variant="muted">Not Published Yet</Badge>
                )}
              </div>

              {currentAllotment ? (
                <>
                  <p className="text-sm font-bold text-foreground sm:text-base">
                    {currentAllotment.courseName || 'Allotted Programme'}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {currentAllotment.collegeName || 'Allotted College'}
                    </span>
                    {currentAllotment.allottedPriority && (
                      <span>· Option #{currentAllotment.allottedPriority}</span>
                    )}
                    {currentAllotment.rankUsed && (
                      <span>· Rank #{currentAllotment.rankUsed}</span>
                    )}
                  </p>
                  {isTrialAllotment && (
                    <p className="text-[11px] font-medium text-amber-800">
                      Indicative Trial Allotment only — not a final seat. Click
                      to view full details.
                    </p>
                  )}
                  {isCancelledForNonJoining && (
                    <p className="text-[11px] font-semibold text-red-700">
                      Allotment validity is completed (not joined before next
                      allotment). You can apply for Reconsider Request after
                      Correction Fee.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-foreground-muted sm:text-sm">
                  No seat allotment has been published for your application yet.
                  Click here to open the Allotment section.
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isCancelledForNonJoining
                  ? 'bg-red-600 text-white group-hover:bg-red-700'
                  : isTrialAllotment
                    ? 'bg-amber-600 text-white group-hover:bg-amber-700'
                    : currentAllotment
                      ? 'bg-emerald-600 text-white group-hover:bg-emerald-700'
                      : 'bg-slate-100 text-primary group-hover:bg-primary group-hover:text-white'
              }`}
            >
              {isCancelledForNonJoining
                ? 'View Cancelled & Reconsider'
                : isTrialAllotment
                  ? 'View Trial Allotment'
                  : currentAllotment
                    ? 'View Allotment & Fee'
                    : 'Open Allotment Section'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </Link>

      {/* Quick Access Action Grid (2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link
          to={ROUTE_PATHS.STUDENT_OPTIONS_INDEX}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#15314B] to-sky-700 text-white shadow-xs">
              <ListOrdered className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <div className="mt-3.5">
            <p className="text-sm font-bold text-foreground">
              Options &amp; Index
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-foreground-muted sm:text-xs">
              Priority options &amp; index marks
            </p>
          </div>
        </Link>

        <Link
          to={ROUTE_PATHS.STUDENT_RANK_LISTS}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-amber-400/60 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
              <Trophy className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-600" />
          </div>
          <div className="mt-3.5">
            <p className="text-sm font-bold text-foreground">Rank Lists</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-foreground-muted sm:text-xs">
              Published merit &amp; category ranks
            </p>
          </div>
        </Link>

        <Link
          to={ROUTE_PATHS.STUDENT_ALLOTMENT}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-emerald-400/60 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between gap-1">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-xs">
              <Award className="h-5 w-5" />
            </div>
            {joiningStatusBadge ? (
              <Badge variant={joiningStatusBadge.variant} className="max-w-[115px] truncate">
                {joiningStatusBadge.label}
              </Badge>
            ) : (
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
            )}
          </div>
          <div className="mt-3.5">
            <p className="text-sm font-bold text-foreground">
              {currentAllotmentName || 'Allotment & Joining'}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-foreground-muted sm:text-xs">
              {isTrialAllotment
                ? 'Trial preview only — not a final seat'
                : 'Allotted seat, fee & college status'}
            </p>
          </div>
        </Link>

        <Link
          to={ROUTE_PATHS.STUDENT_CORRECTIONS}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-violet-400/60 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xs">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-600" />
          </div>
          <div className="mt-3.5">
            <p className="text-sm font-bold text-foreground">
              Corrections &amp; Refunds
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-foreground-muted sm:text-xs">
              Reconsider, options, profile &amp; refunds
            </p>
          </div>
        </Link>
      </div>

      {/* Balanced 2-Column Main Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column (8 cols): Applications + Open Windows */}
        <div className="space-y-5 lg:col-span-8">
          {/* My Admission Applications */}
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white shadow-2xs">
            <CardHeader className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </span>
                My Admission Applications
              </CardTitle>
              <CardDescription className="text-xs">
                Resume draft applications or inspect submitted details and fee
                status.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              {appsQuery.isLoading ? (
                <Skeleton className="h-28 w-full rounded-xl" />
              ) : apps.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    No applications started yet
                  </p>
                  <p className="mt-1 text-xs text-foreground-muted">
                    Select an open admission window below to begin your FYUGP
                    application.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {apps.map((app) => (
                    <div
                      key={app.publicId}
                      className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-slate-50/40 p-4 transition hover:border-primary/35 hover:bg-white sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-foreground">
                            {app.applicationNumber}
                          </span>
                          <Badge
                            variant={
                              app.status === 'COMPLETED' ||
                              app.status === 'SUBMITTED'
                                ? 'success'
                                : app.status === 'DRAFT'
                                  ? 'warning'
                                  : 'accent'
                            }
                          >
                            {app.status.replace(/_/g, ' ')}
                          </Badge>
                          <Badge variant="muted">
                            {app.applicationRouteCode}
                          </Badge>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-foreground-muted">
                            <span>
                              {app.academicYear?.name || 'Academic Year'} ·
                              Updated {formatDateTimeIST(app.updatedAt)}
                            </span>
                            <span className="font-bold tabular-nums text-primary">
                              {app.completionPercentage}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#15314B] to-[#0F8B8D] transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(4, app.completionPercentage))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <Link
                        to={`/student/applications/${app.publicId}`}
                        className="shrink-0"
                      >
                        <Button
                          size="sm"
                          className="w-full rounded-xl sm:w-auto"
                        >
                          {app.status === 'DRAFT' ||
                          app.status === 'READY_FOR_SUBMISSION'
                            ? 'Continue'
                            : 'View Details'}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Open Admission Windows */}
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white shadow-2xs">
            <CardHeader className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <CalendarClock className="h-4 w-4" />
                </span>
                Open Admission Windows
              </CardTitle>
              <CardDescription className="text-xs">
                Active FYUGP admission windows currently accepting applications.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              {windowsQuery.isLoading ? (
                <Skeleton className="h-20 w-full rounded-xl" />
              ) : openWindows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-xs text-foreground-muted">
                  No admission application windows are currently open.
                </p>
              ) : (
                <div className="space-y-3">
                  {openWindows.map((win) => {
                    const existingApp = apps.find(
                      (a) =>
                        a.applicationRouteCode === win.applicationRouteCode &&
                        (!win.academicYear?.publicId ||
                          a.academicYear?.publicId ===
                            win.academicYear.publicId),
                    );
                    const isDraft =
                      existingApp &&
                      (existingApp.status === 'DRAFT' ||
                        existingApp.status === 'READY_FOR_SUBMISSION');
                    return (
                      <div
                        key={win.publicId}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {win.routeName}
                            </p>
                            <Badge variant="success">OPEN</Badge>
                            {existingApp && (
                              <Badge variant="accent">
                                Applied · {existingApp.applicationNumber}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-foreground-muted">
                            {win.academicYear?.name} · Closes{' '}
                            <span className="font-medium text-foreground">
                              {formatDateTimeIST(win.closesAt)}
                            </span>
                          </p>
                        </div>
                        {existingApp ? (
                          <Link
                            to={`/student/applications/${existingApp.publicId}`}
                            className="shrink-0"
                          >
                            <Button
                              size="sm"
                              variant={isDraft ? 'primary' : 'outline'}
                              className="w-full rounded-xl sm:w-auto"
                            >
                              {isDraft ? 'Continue Application' : 'View Application'}
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                          </Link>
                        ) : (
                          <Button
                            size="sm"
                            className="rounded-xl"
                            loading={startAppMutation.isPending}
                            onClick={() =>
                              startAppMutation.mutate({
                                academicYearPublicId: win.academicYear!.publicId,
                                applicationRouteCode: win.applicationRouteCode,
                              })
                            }
                          >
                            <Plus className="h-4 w-4" />
                            Start Application
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (4 cols): Corrections/Refunds Callout + Notifications */}
        <div className="space-y-5 lg:col-span-4">
          {/* Post-Submission Services Card */}
          <Card className="overflow-hidden rounded-2xl border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-teal-50/60 shadow-2xs">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xs">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    Requests &amp; Fee Refunds
                  </p>
                  <p className="text-[11px] text-foreground-muted">
                    Post-submission student services
                  </p>
                </div>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                  Correction Fee (₹250 · SBI e-Pay)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                  Reconsider, Option Change &amp; Profile Edit
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Fee Refund Request with Bank Details
                </li>
              </ul>
              <Link to={ROUTE_PATHS.STUDENT_CORRECTIONS} className="block pt-1">
                <Button size="sm" className="w-full rounded-xl">
                  Open Requests &amp; Refunds
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Notifications */}
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white shadow-2xs">
            <CardHeader className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Bell className="h-4 w-4" />
                </span>
                Recent Updates
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {notifQuery.isLoading ? (
                <Skeleton className="h-24 w-full rounded-xl" />
              ) : (notifQuery.data || []).length === 0 ? (
                <p className="py-4 text-center text-xs text-foreground-muted">
                  No notifications yet.
                </p>
              ) : (
                <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                  {(notifQuery.data || []).slice(0, 8).map((n) => (
                    <div
                      key={n.publicId}
                      className="rounded-xl border-l-2 border-l-primary border border-slate-100 bg-slate-50/60 p-3 text-xs"
                    >
                      <p className="font-semibold text-foreground">{n.title}</p>
                      <p className="mt-0.5 leading-relaxed text-slate-600">
                        {n.message}
                      </p>
                      <p className="mt-1 text-[10px] tabular-nums text-foreground-muted">
                        {formatDateTimeIST(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
