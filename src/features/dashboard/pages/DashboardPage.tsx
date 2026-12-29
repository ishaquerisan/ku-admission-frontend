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
  Link2,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { formatDateIST, formatDateTimeIST, formatNumber } from '@/lib/formatters';
import { dashboardApi } from '../api/dashboard.api';
import { PageHeader } from '@/components/common/PageHeader';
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
      description: `Map shared colleges to ${streamCode} programmes.`,
      to: ROUTE_PATHS.COLLEGE_COURSE_OFFERINGS,
      icon: Link2,
      permission: PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ,
    },
    {
      label: `${streamCode} Applications`,
      description: `Monitor and manage ${streamCode} student applications.`,
      to: ROUTE_PATHS.ADMIN_APPLICATIONS,
      icon: FileText,
      permission: PERMISSIONS.APPLICATIONS_READ,
    },
    {
      label: `${streamCode} Eligibility & Index Rules`,
      description: `Configure ${streamCode} eligibility conditions and index formulas.`,
      to: ROUTE_PATHS.COURSE_ELIGIBILITY_RULES,
      icon: ShieldCheck,
      permission: PERMISSIONS.ELIGIBILITY_RULES_READ,
    },
    {
      label: `${streamCode} Ranking Policies`,
      description: `Configure stream-specific ranking, bonus & tie-break policy.`,
      to: ROUTE_PATHS.STREAM_RANKING_POLICIES,
      icon: SlidersHorizontal,
      permission: PERMISSIONS.RANKING_POLICIES_READ,
    },
  ].filter((a) => hasPermission(user, a.permission));

  return (
    <div>
      <PageHeader
        title={`${streamCode} — ${streamName}`}
        description={
          activeAdmissionCycle
            ? `Active Cycle: ${activeAdmissionCycle.name} (${activeAdmissionCycle.code}) · All stream metrics and navigation below are scoped to ${streamCode}.`
            : `Kannur University Centralised Admission Portal · All stream metrics and navigation below are scoped to ${streamCode}.`
        }
        actions={
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs">
            {healthQuery.data?.status === 'ok' ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-status-success" />
                <span className="font-medium text-foreground">
                  API &amp; Database Operational
                </span>
              </>
            ) : healthQuery.isLoading ? (
              <span className="text-foreground-muted">Checking API status…</span>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-status-warning" />
                <span className="font-medium text-status-warning">
                  Service Degraded
                </span>
              </>
            )}
          </div>
        }
      />

      {summaryQuery.isError ? (
        <ErrorState
          title="Could not load dashboard metrics"
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <>
          {/* Stream-Scoped KPIs */}
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
              {streamCode} Stream Overview (Isolated per Academic Level)
            </h2>
            <Badge variant="accent">{streamCode} Workspace</Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    {streamCode} Courses
                  </p>
                  <BookOpen className="h-4 w-4 text-primary" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-20" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(sm?.coursesCount ?? 0)}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  Programmes configured under {streamCode}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    {streamCode} Offerings
                  </p>
                  <Link2 className="h-4 w-4 text-accent" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-20" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(sm?.offeringsCount ?? 0)}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  College-course offerings in {streamCode}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    {streamCode} Applications
                  </p>
                  <FileText className="h-4 w-4 text-status-success" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-20" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(sm?.applicationsCount ?? 0)}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  Student applications submitted in {streamCode}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    {streamCode} Rules &amp; Policies
                  </p>
                  <Calculator className="h-4 w-4 text-secondaryAccent" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-24" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(
                      (sm?.eligibilityRulesCount ?? 0) + (sm?.indexRulesCount ?? 0),
                    )}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  {sm?.eligibilityRulesCount ?? 0} eligibility · {sm?.indexRulesCount ?? 0} index ·{' '}
                  {sm?.rankingPoliciesCount ?? 0} ranking
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Common Shared Platform KPIs */}
          <div className="mb-2 mt-6 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
              Common Platform Masters (Shared across UG, PG, B.Ed &amp; PG Dept)
            </h2>
            <Badge variant="default">Shared Common Data</Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    Affiliated Colleges
                  </p>
                  <Building2 className="h-4 w-4 text-primary" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-20" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(summary?.totalColleges ?? 0)}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  Shared institution master across all streams
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    Total Users / Active
                  </p>
                  <Users className="h-4 w-4 text-status-success" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-24" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(summary?.totalUsers)}{' '}
                    <span className="text-sm font-normal text-foreground-muted">
                      / {formatNumber(summary?.activeUsers)}
                    </span>
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  Single login &amp; RBAC directory
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    Configured Roles
                  </p>
                  <ShieldCheck className="h-4 w-4 text-accent" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-20" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {formatNumber(summary?.configuredRoles)}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-muted">
                  Active role-based access profiles
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                    Current Academic Year
                  </p>
                  <CalendarRange className="h-4 w-4 text-secondaryAccent" />
                </div>
                {summaryQuery.isLoading ? (
                  <Skeleton className="mt-3 h-8 w-28" />
                ) : summary?.currentAcademicYear ? (
                  <>
                    <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                      {summary.currentAcademicYear.name}
                    </p>
                    <p className="mt-1 text-xs text-foreground-muted">
                      {formatDateIST(summary.currentAcademicYear.startDate)} –{' '}
                      {formatDateIST(summary.currentAcademicYear.endDate)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-lg font-semibold text-status-warning">
                      Not Configured
                    </p>
                    <p className="mt-1 text-xs text-foreground-muted">
                      Activate an academic year in setup
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                View all logs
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
              <ul className="divide-y divide-border">
                {activityQuery.data.map((item) => (
                  <li
                    key={item.publicId}
                    className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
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
                      <p className="mt-0.5 text-xs text-foreground-muted">
                        {item.actor
                          ? `${item.actor.fullName} (${item.actor.email || 'user'})`
                          : 'System / Unauthenticated'}{' '}
                        · Module: {item.module}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-foreground-muted">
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
            <CardTitle>{streamCode} Quick Actions</CardTitle>
            <CardDescription>
              Direct shortcuts for the active {streamName} workspace.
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
                    className="flex items-center justify-between rounded-md border border-border p-3.5 transition-colors hover:border-primary/40 hover:bg-slate-50"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {action.label}
                        </p>
                        <p className="text-xs text-foreground-muted">
                          {action.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-foreground-muted" />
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
