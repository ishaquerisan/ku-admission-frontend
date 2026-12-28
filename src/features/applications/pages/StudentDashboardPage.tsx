import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  FileText,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { applicationsApi } from '../api/applications.api';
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Welcome, {user?.fullName}
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Track your Kannur University FYUGP admission application progress and
          notices.
        </p>
      </div>

      {/* Existing Applications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            My Admission Applications
          </CardTitle>
          <CardDescription>
            Resume drafts or inspect submitted application details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {appsQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : apps.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              You have not started an application yet. Select an open admission
              window below to begin.
            </p>
          ) : (
            <div className="space-y-3">
              {apps.map((app) => (
                <div
                  key={app.publicId}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-primary">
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
                      Academic Year: {app.academicYear?.name} · Route:{' '}
                      {app.applicationRouteCode} · Completion:{' '}
                      <strong className="tabular-nums">
                        {app.completionPercentage}%
                      </strong>
                    </p>
                    <div className="h-1.5 w-56 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-accent transition-all"
                        style={{ width: `${app.completionPercentage}%` }}
                      />
                    </div>
                  </div>
                  <Link to={`/student/applications/${app.publicId}`}>
                    <Button variant="primary" size="sm">
                      {app.status === 'DRAFT' ||
                      app.status === 'READY_FOR_SUBMISSION'
                        ? 'Continue Draft'
                        : 'View Application'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Open Admission Windows */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" />
              Open Admission Windows
            </CardTitle>
            <CardDescription>
              Start a new application for an active academic year and route.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {windowsQuery.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : openWindows.length === 0 ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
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
                    className="flex flex-col justify-between gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {w.routeName}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        Academic Year: {w.academicYear?.name} · Closes:{' '}
                        {formatDateTimeIST(w.closesAt)}
                      </p>
                    </div>
                    {alreadyStarted ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Started
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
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

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-secondaryAccent" />
              Recent Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(notifQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(notifQuery.data || []).slice(0, 6).map((n) => (
                  <li key={n.publicId} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      {n.message}
                    </p>
                    <p className="mt-1 text-[11px] tabular-nums text-foreground-muted">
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
