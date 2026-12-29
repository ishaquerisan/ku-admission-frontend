import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  CalendarRange,
  CheckCircle2,
  FileText,
  FileWarning,
  GitBranch,
  Layers,
  Link2,
  ListChecks,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { formatDateIST, formatDateTimeIST, formatNumber } from '@/lib/formatters';
import { dashboardApi } from '../api/dashboard.api';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export function DashboardPage() {
  const { user } = useAuth();
  const { activeAdmissionType, activeAdmissionCycle } = useAdmissionContext();

  const streamCode = activeAdmissionType?.code ?? 'UG';
  const streamName = activeAdmissionType?.name ?? 'Undergraduate Admission';

  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary', activeAdmissionType?.publicId],
    queryFn: dashboardApi.getSummary,
  });

  const activityQuery = useQuery({
    queryKey: ['dashboard', 'recent-activity'],
    queryFn: () => dashboardApi.getRecentActivity(8),
  });

  const healthQuery = useQuery({
    queryKey: ['system', 'health'],
    queryFn: dashboardApi.getHealth,
    refetchInterval: 60 * 1000,
  });

  const summary = summaryQuery.data;
  const sm = summary?.streamMetrics;

  const pipelineStages = [
    {
      step: '01',
      label: 'Applications',
      caption: 'Review & edit student entries',
      to: ROUTE_PATHS.ADMIN_APPLICATIONS,
      icon: FileText,
      permission: PERMISSIONS.APPLICATIONS_READ,
      tint: 'from-blue-500/10 to-blue-600/5 text-blue-700 border-blue-200/70',
    },
    {
      step: '02',
      label: 'Index Marks',
      caption: 'Generate 3-step course scores',
      to: ROUTE_PATHS.COURSE_EVALUATIONS,
      icon: Calculator,
      permission: PERMISSIONS.COURSE_EVALUATIONS_READ,
      tint: 'from-indigo-500/10 to-indigo-600/5 text-indigo-700 border-indigo-200/70',
    },
    {
      step: '03',
      label: 'Seat Matrix',
      caption: 'Generate category seat splits',
      to: ROUTE_PATHS.SEAT_MATRIX_WORKSPACE,
      icon: Layers,
      permission: PERMISSIONS.SEAT_MATRIX_VIEW,
      tint: 'from-teal-500/10 to-teal-600/5 text-teal-700 border-teal-200/70',
    },
    {
      step: '04',
      label: 'Rank Lists',
      caption: 'Generate & publish rank batches',
      to: ROUTE_PATHS.RANK_LISTS,
      icon: ListChecks,
      permission: PERMISSIONS.RANK_LIST_VIEW,
      tint: 'from-emerald-500/10 to-emerald-600/5 text-emerald-700 border-emerald-200/70',
    },
    {
      step: '05',
      label: 'Allotment',
      caption: 'Run IGCVR Trial & Official',
      to: ROUTE_PATHS.ALLOTMENT_WORKSPACE,
      icon: GitBranch,
      permission: PERMISSIONS.ALLOTMENT_RUN_VIEW,
      tint: 'from-violet-500/10 to-violet-600/5 text-violet-700 border-violet-200/70',
    },
    {
      step: '06',
      label: 'Joining & Defects',
      caption: 'Track admitted, rejected & memos',
      to: ROUTE_PATHS.ADMISSION_CONFIRMATION,
      icon: ShieldCheck,
      permission: PERMISSIONS.ADMISSION_CONFIRMATION_VIEW,
      tint: 'from-amber-500/10 to-amber-600/5 text-amber-700 border-amber-200/70',
    },
  ].filter((s) => hasPermission(user, s.permission));

  const streamQuickActions = [
    {
      label: `${streamCode} Courses / Programmes`,
      description: `Manage ${streamName} programmes and course master.`,
      to: ROUTE_PATHS.COURSES,
      icon: BookOpen,
      permission: PERMISSIONS.COURSES_READ,
    },
    {
      label: `${streamCode} College Offerings`,
      description: `Configure seats, course type, and college mappings.`,
      to: ROUTE_PATHS.COLLEGE_COURSE_OFFERINGS,
      icon: Link2,
      permission: PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ,
    },
    {
      label: `${streamCode} Eligibility Rules`,
      description: `Configure ${streamCode} eligibility conditions per course.`,
      to: ROUTE_PATHS.COURSE_ELIGIBILITY_RULES,
      icon: ShieldCheck,
      permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
    },
    {
      label: `${streamCode} Defect Memos`,
      description: `Review and resolve college-issued defect memos.`,
      to: `${ROUTE_PATHS.ADMISSION_CONFIRMATION}?tab=defects`,
      icon: FileWarning,
      permission: PERMISSIONS.ADMISSION_CONFIRMATION_VIEW,
    },
  ].filter((a) => hasPermission(user, a.permission));

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B1F36] via-[#0F2942] to-[#0D6E6E] p-6 text-white shadow-panel">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-teal-200 ring-1 ring-white/20">
                {streamCode} Admission Workspace
              </span>
              {activeAdmissionCycle && (
                <span className="inline-flex items-center rounded-full bg-teal-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-white ring-1 ring-teal-300/30">
                  {activeAdmissionCycle.code} · {activeAdmissionCycle.name}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {streamCode} — {streamName}
            </h1>
            <p className="max-w-2xl text-sm text-slate-200/90">
              Kannur University Centralised Admission Portal · Manage applications, index scores,
              seat matrices, rank lists, IGCVR allotment, and college admissions in one structured workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs backdrop-blur-sm ring-1 ring-white/15">
              {healthQuery.data?.status === 'ok' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  <span className="font-semibold text-white">API &amp; DB Operational</span>
                </>
              ) : healthQuery.isLoading ? (
                <span className="text-slate-200">Checking system health…</span>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-300" />
                  <span className="font-semibold text-amber-200">Service Degraded</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admission Workflow Pipeline Stepper */}
      {pipelineStages.length > 0 && (
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {streamCode} Admission Pipeline
            </h2>
            <span className="text-xs text-slate-400">Click any stage to open</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {pipelineStages.map((stage) => {
              const Icon = stage.icon;
              return (
                <Link
                  key={stage.to}
                  to={stage.to}
                  className={`group flex flex-col justify-between rounded-xl border bg-gradient-to-br p-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-card ${stage.tint}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold opacity-75">
                      STEP {stage.step}
                    </span>
                    <Icon className="h-4 w-4 transition-transform group-hover:scale-110" />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-bold text-slate-900">{stage.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{stage.caption}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {summaryQuery.isError ? (
        <ErrorState
          title="Could not load dashboard metrics"
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <>
          {/* Stream-Scoped KPIs */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {streamCode} Stream Overview
              </h2>
              <Badge variant="accent">{streamCode} Scoped</Badge>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="hover:shadow-panel">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {streamCode} Courses
                    </p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BookOpen className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-20" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                      {formatNumber(sm?.coursesCount ?? 0)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Programmes configured under {streamCode}
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-panel">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {streamCode} Offerings
                    </p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Link2 className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-20" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                      {formatNumber(sm?.offeringsCount ?? 0)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    College-course offerings in {streamCode}
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-panel">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {streamCode} Applications
                    </p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <FileText className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-20" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                      {formatNumber(sm?.applicationsCount ?? 0)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Student applications submitted in {streamCode}
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-panel">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {streamCode} Rules &amp; Policies
                    </p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Calculator className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-24" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                      {formatNumber(
                        (sm?.eligibilityRulesCount ?? 0) + (sm?.indexRulesCount ?? 0),
                      )}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    {sm?.eligibilityRulesCount ?? 0} eligibility · {sm?.indexRulesCount ?? 0} index ·{' '}
                    {sm?.rankingPoliciesCount ?? 0} ranking
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Common Shared Platform KPIs */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Common Platform Masters
              </h2>
              <Badge variant="default">Shared Across Streams</Badge>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Affiliated Colleges
                    </p>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-primary">
                      <Building2 className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-20" />
                  ) : (
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                      {formatNumber(summary?.totalColleges ?? 0)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Shared institution master
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Users (Total / Active)
                    </p>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <Users className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-24" />
                  ) : (
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                      {formatNumber(summary?.totalUsers)}{' '}
                      <span className="text-sm font-medium text-slate-400">
                        / {formatNumber(summary?.activeUsers)}
                      </span>
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Single login &amp; RBAC directory
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Configured Roles
                    </p>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-20" />
                  ) : (
                    <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                      {formatNumber(summary?.configuredRoles)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500">
                    Active role-based access profiles
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Current Academic Year
                    </p>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <CalendarRange className="h-4 w-4" />
                    </div>
                  </div>
                  {summaryQuery.isLoading ? (
                    <Skeleton className="mt-3 h-8 w-28" />
                  ) : summary?.currentAcademicYear ? (
                    <>
                      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                        {summary.currentAcademicYear.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDateIST(summary.currentAcademicYear.startDate)} –{' '}
                        {formatDateIST(summary.currentAcademicYear.endDate)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 text-lg font-bold text-amber-600">
                        Not Configured
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Activate an academic year in setup
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* Activity + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                Recent Administrative Activity
              </CardTitle>
              <CardDescription>
                Latest audited actions recorded across the portal.
              </CardDescription>
            </div>
            {hasPermission(user, PERMISSIONS.AUDIT_LOGS_READ) && (
              <Link
                to={ROUTE_PATHS.AUDIT_LOGS}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-100"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {activityQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : activityQuery.isError ? (
              <ErrorState
                message="Unable to load recent activity."
                onRetry={() => activityQuery.refetch()}
              />
            ) : !activityQuery.data || activityQuery.data.length === 0 ? (
              <EmptyState
                icon={<ScrollText className="h-5 w-5" />}
                title="No administrative activity yet"
                description="Audit entries will appear here as administrators manage streams, courses, applications, and rules."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {activityQuery.data.map((item) => (
                  <li
                    key={item.publicId}
                    className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                          {item.action}
                        </span>
                        <Badge
                          variant={
                            item.outcome === 'SUCCESS' ? 'success' : 'danger'
                          }
                        >
                          {item.outcome}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.actor
                          ? `${item.actor.fullName} (${item.actor.email || 'user'})`
                          : 'System / Unauthenticated'}{' '}
                        · Module: {item.module}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-400">
                      {formatDateTimeIST(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{streamCode} Quick Configuration</CardTitle>
            <CardDescription>
              Frequently used setup &amp; review modules for {streamName}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {streamQuickActions.length === 0 ? (
              <EmptyState
                title="No shortcuts available"
                description="Your current role has read-only overview access."
              />
            ) : (
              streamQuickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 transition-all hover:border-teal-300 hover:bg-teal-50/30 hover:shadow-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-accent group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {action.label}
                        </p>
                        <p className="text-xs text-slate-500">
                          {action.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
