import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  ArrowLeftRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileCheck2,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { collegeOperationsApi } from '../api/college-operations.api';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function CollegeDashboardPage() {
  const { activeAdmissionType, activeAdmissionCycle } = useAdmissionContext();

  const dashboardQuery = useQuery({
    queryKey: [
      'college-operations',
      'dashboard',
      activeAdmissionType?.publicId,
      activeAdmissionCycle?.publicId,
    ],
    queryFn: () => collegeOperationsApi.getDashboard(),
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <ErrorState
        title="Unable to load college dashboard"
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const { college, metrics, generatedAt } = dashboardQuery.data;

  const pipelineCards = [
    {
      label: 'Allotted Students',
      value: metrics.allottedCount,
      sub: `${metrics.acceptedCount} marked interested`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=all`,
      icon: Users,
      accent: 'from-blue-500 to-indigo-600',
      softBg: 'bg-blue-50 text-blue-600',
      borderAccent: 'border-l-blue-500',
    },
    {
      label: 'Reported at College',
      value: metrics.reportedCount,
      sub: `Docs verified: ${metrics.documentsVerifiedCount}`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=reported`,
      icon: UserCheck,
      accent: 'from-teal-500 to-emerald-600',
      softBg: 'bg-teal-50 text-teal-600',
      borderAccent: 'border-l-teal-500',
    },
    {
      label: 'Payment Confirmed',
      value: metrics.paymentConfirmedCount,
      sub: `${metrics.paymentPendingCount} pending (L9)`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=payment_pending`,
      icon: CreditCard,
      accent: 'from-emerald-500 to-green-600',
      softBg: 'bg-emerald-50 text-emerald-600',
      borderAccent: 'border-l-emerald-500',
    },
    {
      label: 'Temporary Joining',
      value: metrics.temporaryJoinedCount,
      sub: 'Awaiting permanent conversion',
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=temp_joined`,
      icon: Clock,
      accent: 'from-amber-500 to-orange-500',
      softBg: 'bg-amber-50 text-amber-600',
      borderAccent: 'border-l-amber-500',
    },
    {
      label: 'Permanent Admissions',
      value: metrics.permanentJoinedCount,
      sub: `${metrics.notJoinedOrCancelledCount} cancelled / not joined`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=perm_joined`,
      icon: CheckCircle2,
      accent: 'from-green-600 to-emerald-700',
      softBg: 'bg-green-50 text-green-700',
      borderAccent: 'border-l-green-600',
    },
  ];

  const operationsCards = [
    {
      label: 'Open Defect Memos',
      value: metrics.defectsOpen + metrics.defectsResponded,
      sub: `${metrics.defectsOverdue} overdue · ${metrics.defectsResolved} resolved`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=defects`,
      icon: AlertTriangle,
      softBg:
        metrics.defectsOverdue > 0
          ? 'bg-red-50 text-red-600'
          : 'bg-amber-50 text-amber-600',
      borderAccent:
        metrics.defectsOverdue > 0 ? 'border-l-red-500' : 'border-l-amber-500',
    },
    {
      label: 'Live Seat Vacancies',
      value: metrics.totalVacancy,
      sub: `Intake: ${metrics.totalSanctionedIntake} + ${metrics.totalAdditionalSeats} addl`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=vacancies`,
      icon: BarChart3,
      softBg: 'bg-indigo-50 text-indigo-600',
      borderAccent: 'border-l-indigo-500',
    },
    {
      label: 'Spot Admissions',
      value: metrics.totalSpotAllocated,
      sub: `${metrics.activeSpotSessions} active session(s)`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=spot`,
      icon: Sparkles,
      softBg: 'bg-violet-50 text-violet-600',
      borderAccent: 'border-l-violet-500',
    },
    {
      label: 'TC Issued & Transfers',
      value: metrics.tcIssuedCount,
      sub: `${metrics.pendingTransfers} pending transfer ack`,
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=transfers`,
      icon: ArrowLeftRight,
      softBg: 'bg-slate-100 text-slate-700',
      borderAccent: 'border-l-slate-500',
    },
    {
      label: 'Section Messages',
      value: metrics.unreadMessages,
      sub: 'Unread university section threads',
      to: `${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=messages`,
      icon: Mail,
      softBg:
        metrics.unreadMessages > 0
          ? 'bg-amber-50 text-amber-600'
          : 'bg-cyan-50 text-cyan-600',
      borderAccent:
        metrics.unreadMessages > 0 ? 'border-l-amber-500' : 'border-l-cyan-500',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Executive College Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b1f3a] via-[#12315b] to-[#0f4c5c] p-6 text-white shadow-lg shadow-slate-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-teal-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-28 h-44 w-44 rounded-full bg-cyan-400/10 blur-2xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {college?.collegeCode && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-200 ring-1 ring-white/20">
                  {college.collegeCode}
                </span>
              )}
              {activeAdmissionCycle?.code && (
                <span className="rounded-full bg-teal-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-teal-100 ring-1 ring-teal-300/30">
                  {activeAdmissionCycle.code}
                </span>
              )}
              {college?.district && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-teal-300" />
                  {college.district}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {college ? college.name : 'College Admission Dashboard'}
            </h2>
            <p className="text-xs text-slate-200/90 sm:text-sm">
              Real-time server-aggregated admission counts, verification status, seat vacancies, and section communications.
              <span className="ml-2 text-teal-200/90">
                Synced at {new Date(generatedAt).toLocaleTimeString()}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => dashboardQuery.refetch()}
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation`}>
              <Button
                size="sm"
                className="bg-teal-400 font-semibold text-slate-950 hover:bg-teal-300"
              >
                <ClipboardCheck className="h-4 w-4" />
                Verify Docs &amp; Record Joining
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Section 1: Admissions Pipeline */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Admissions Pipeline
          </h3>
          <Link
            to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students&filter=all`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            View all students <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {pipelineCards.map((c) => {
            const Icon = c.icon;
            return (
              <Link key={c.label} to={c.to} className="group block">
                <Card
                  className={`h-full border-l-4 ${c.borderAccent} bg-white shadow-xs transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-md`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                      <div className={`rounded-lg p-2 ${c.softBg}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                      {c.value}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-slate-500">{c.sub}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 2: Seats, Defects, Spot & Comms */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Vacancies, Compliance &amp; Communications
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {operationsCards.map((c) => {
            const Icon = c.icon;
            return (
              <Link key={c.label} to={c.to} className="group block">
                <Card
                  className={`h-full border-l-4 ${c.borderAccent} bg-white shadow-xs transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-md`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                      <div className={`rounded-lg p-2 ${c.softBg}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                      {c.value}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-slate-500">{c.sub}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 3: Quick Action Command Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Reporting &amp; Original Verification
              </h4>
              <p className="text-xs leading-relaxed text-slate-500">
                Record physical reporting, inspect original documents per item, issue or resolve
                defect memos, and complete temporary or permanent joining.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation`}>
                <Button size="sm" variant="primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verification Workspace
                </Button>
              </Link>
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=students`}>
                <Button size="sm" variant="outline">
                  Allotted List
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Building2 className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Seat Matrix, Quotas &amp; Spot
              </h4>
              <p className="text-xs leading-relaxed text-slate-500">
                Track approved Level 6 seat pools, quota occupancy, live vacancies, and conduct
                concurrency-safe spot admissions during authorised windows.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=vacancies`}>
                <Button size="sm" variant="outline">
                  Seat Matrix
                </Button>
              </Link>
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=quotas`}>
                <Button size="sm" variant="outline">
                  Quotas
                </Button>
              </Link>
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=spot`}>
                <Button size="sm" variant="outline">
                  Spot Admissions
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white shadow-xs">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Mail className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Transfers, TCs &amp; University Section
              </h4>
              <p className="text-xs leading-relaxed text-slate-500">
                Acknowledge official transfers, issue or print numbered Transfer Certificates,
                export audited CSV registers, and message University Sections.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=transfers`}>
                <Button size="sm" variant="outline">
                  Transfers &amp; TC
                </Button>
              </Link>
              <Link to={`${ROUTE_PATHS.COLLEGE_HOME}/operations?tab=messages`}>
                <Button size="sm" variant="outline">
                  Messages
                  {metrics.unreadMessages > 0 && (
                    <Badge variant="warning" className="ml-1">
                      {metrics.unreadMessages}
                    </Badge>
                  )}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
