import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Bell,
  CalendarClock,
  CheckCircle2,
  FileText,
  ListOrdered,
  Plus,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { applicationsApi } from '../api/applications.api';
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

  const confirmationQuery = useQuery({
    queryKey: ['student', 'my-allotment-confirmation'],
    queryFn: admissionConfirmationApi.getStudentConfirmation,
    retry: false,
  });

  const confirmation = confirmationQuery.data;
  const joiningStatusBadge = (() => {
    if (!confirmation) return null;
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
      return { label: 'Docs Verified · Ready to Join', variant: 'accent' as const };
    }
    if (confirmation.reportingStatus === 'REPORTED') {
      return { label: 'Reported at College', variant: 'accent' as const };
    }
    if (
      confirmation.paymentStatus === 'SUCCESS' ||
      confirmation.paymentStatus === 'NOT_REQUIRED'
    ) {
      return { label: 'Fee Paid · Report to College', variant: 'success' as const };
    }
    return { label: 'Seat Allotted', variant: 'default' as const };
  })();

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

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#0F6C74] p-6 text-white shadow-md sm:p-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-teal-300/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-sky-300/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" />
              Kannur University FYUGP Admissions
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome, {user?.fullName}
            </h1>
            <p className="max-w-xl text-sm text-slate-200/90">
              Manage your admission application, review calculated index marks,
              check published rank lists, and confirm your seat allotment in one
              place.
            </p>
          </div>

          {primaryApp && (
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <span className="font-mono text-xs text-teal-200">
                {primaryApp.applicationNumber}
              </span>
              <Link to={`/student/applications/${primaryApp.publicId}`}>
                <Button
                  size="md"
                  className="w-full bg-white text-primary hover:bg-slate-100 sm:w-auto"
                >
                  {primaryApp.status === 'DRAFT' ||
                  primaryApp.status === 'READY_FOR_SUBMISSION'
                    ? 'Continue Application'
                    : 'View Application'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Quick Access Feature Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to={ROUTE_PATHS.STUDENT_OPTIONS_INDEX}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-sky-700 text-white shadow-xs">
              <ListOrdered className="h-5 w-5" />
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-foreground-muted transition-all group-hover:bg-primary group-hover:text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-foreground">
            Applied Options &amp; Index Marks
          </p>
          <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
            Review your priority-ordered college preferences and calculated
            index marks.
          </p>
        </Link>

        <Link
          to={ROUTE_PATHS.STUDENT_RANK_LISTS}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-400/60 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
              <Trophy className="h-5 w-5" />
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-foreground-muted transition-all group-hover:bg-amber-500 group-hover:text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-foreground">
            Published Rank List
          </p>
          <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
            Check your published general and category merit ranks for applied
            courses.
          </p>
        </Link>

        <Link
          to={ROUTE_PATHS.STUDENT_ALLOTMENT}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-surface p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-400/60 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
              <Award className="h-5 w-5" />
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-foreground-muted transition-all group-hover:bg-emerald-600 group-hover:text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              Allotment &amp; Joining Status
            </p>
            {joiningStatusBadge && (
              <Badge variant={joiningStatusBadge.variant}>
                {joiningStatusBadge.label}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
            View your allotted college, fee payment, document verification, and
            college joining status.
          </p>
        </Link>
      </div>

      {/* Existing Applications */}
      <Card className="rounded-2xl border-slate-200/80 shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="h-4 w-4" />
            </span>
            My Admission Applications
          </CardTitle>
          <CardDescription>
            Resume drafts or inspect submitted application details and fee
            status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {appsQuery.isLoading ? (
            <Skeleton className="h-28 w-full rounded-xl" />
          ) : apps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                No admission applications started yet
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
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition-colors hover:bg-white sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-primary">
                        {app.applicationNumber}
                      </span>
                      <Badge
                        variant={
                          app.status === 'COMPLETED'
                            ? 'success'
                            : app.status === 'AWAITING_PAYMENT' ||
                                app.status === 'SUBMITTED'
                              ? 'accent'
                              : 'warning'
                        }
                      >
                        {app.status.replace(/_/g, ' ')}
                      </Badge>
                      <Badge variant="default">
                        Payment: {app.paymentStatus.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-foreground-muted">
                      {app.academicYear?.name} · Route:{' '}
                      <span className="font-medium text-foreground">
                        {app.applicationRouteCode}
                      </span>
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                          style={{ width: `${app.completionPercentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-foreground">
                        {app.completionPercentage}%
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/student/applications/${app.publicId}`}
                    className="w-full sm:w-auto"
                  >
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full sm:w-auto"
                    >
                      {app.status === 'DRAFT' ||
                      app.status === 'READY_FOR_SUBMISSION'
                        ? 'Continue Draft'
                        : 'Open Application'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Open Admission Windows & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="rounded-2xl border-slate-200/80 shadow-xs lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <CalendarClock className="h-4 w-4" />
              </span>
              Open Admission Windows
            </CardTitle>
            <CardDescription>
              Start a new application for an active academic year and route.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {windowsQuery.isLoading ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : openWindows.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
                No admission windows are currently open. Please check back when
                the university publishes the schedule.
              </div>
            ) : (
              openWindows.map((w) => {
                const alreadyStarted = apps.some(
                  (a) =>
                    a.academicYear?.publicId === w.academicYear?.publicId &&
                    a.applicationRouteCode === w.applicationRouteCode,
                );
                return (
                  <div
                    key={w.publicId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        {w.routeName}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {w.academicYear?.name} · Closes:{' '}
                        <span className="font-medium text-foreground">
                          {formatDateTimeIST(w.closesAt)}
                        </span>
                      </p>
                    </div>
                    {alreadyStarted ? (
                      <Badge variant="success" className="w-fit gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Started
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        className="w-full sm:w-auto"
                        loading={startAppMutation.isPending}
                        onClick={() =>
                          w.academicYear &&
                          startAppMutation.mutate({
                            academicYearPublicId: w.academicYear.publicId,
                            applicationRouteCode: w.applicationRouteCode,
                          })
                        }
                      >
                        <Plus className="h-4 w-4" />
                        Start Application
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 shadow-xs lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-secondaryAccent">
                <Bell className="h-4 w-4" />
              </span>
              Recent Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(notifQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">
                No notifications yet.
              </p>
            ) : (
              <ul className="space-y-3 text-sm">
                {(notifQuery.data || []).slice(0, 6).map((n) => (
                  <li
                    key={n.publicId}
                    className="relative rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 pl-4"
                  >
                    <span className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-accent" />
                    <p className="text-xs font-semibold text-foreground">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-foreground-muted">
                      {n.message}
                    </p>
                    <p className="mt-1.5 text-[11px] tabular-nums text-foreground-muted">
                      {formatDateTimeIST(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
