import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Pencil, PowerOff } from 'lucide-react';
import { toast } from 'sonner';
import { collegesApi, type CollegeStatus } from '../api/colleges.api';
import { EditCollegeModal } from '../components/EditCollegeModal';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import {
  affiliationsApi,
  collegeCoursesApi,
  courseIntakesApi,
} from '@/features/college-courses/api/college-courses.api';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

type TabKey = 'overview' | 'programmes' | 'offerings' | 'intakes' | 'affiliations' | 'staff';

export function CollegeDetailsPage() {
  const { publicId = '' } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canUpdate = hasPermission(user, PERMISSIONS.COLLEGES_UPDATE);
  const canChangeStatus = hasPermission(user, PERMISSIONS.COLLEGES_CHANGE_STATUS);

  const [tab, setTab] = React.useState<TabKey>('overview');
  const [editOpen, setEditOpen] = React.useState(false);

  const statusMutation = useMutation({
    mutationFn: (status: CollegeStatus) => collegesApi.updateStatus(publicId, status),
    onSuccess: (updated) => {
      toast.success(
        `${updated.name} is now ${updated.status}.${
          updated.status === 'ACTIVE'
            ? ' It will appear in student apply options.'
            : ' It is hidden from student apply options.'
        }`,
      );
      queryClient.invalidateQueries({ queryKey: ['colleges'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const collegeQuery = useQuery({
    queryKey: ['colleges', publicId],
    queryFn: () => collegesApi.getById(publicId),
    enabled: Boolean(publicId),
  });

  const coursesQuery = useQuery({
    queryKey: ['colleges', publicId, 'courses'],
    queryFn: () => collegesApi.getCourses(publicId),
    enabled: Boolean(publicId) && tab === 'programmes',
  });

  const offeringsQuery = useQuery({
    queryKey: ['offerings', { collegePublicId: publicId }],
    queryFn: () => collegeCoursesApi.listOfferings({ collegePublicId: publicId, limit: 50 }),
    enabled: Boolean(publicId) && tab === 'offerings',
  });

  const intakesQuery = useQuery({
    queryKey: ['intakes', { collegePublicId: publicId }],
    queryFn: () => courseIntakesApi.list({ collegePublicId: publicId, limit: 50 }),
    enabled: Boolean(publicId) && tab === 'intakes',
  });

  const affiliationsQuery = useQuery({
    queryKey: ['affiliations', { collegePublicId: publicId }],
    queryFn: () => affiliationsApi.list({ collegePublicId: publicId, limit: 50 }),
    enabled: Boolean(publicId) && tab === 'affiliations',
  });

  const staffQuery = useQuery({
    queryKey: ['colleges', publicId, 'staff'],
    queryFn: () => collegesApi.getStaff(publicId),
    enabled: Boolean(publicId) && tab === 'staff',
  });

  if (collegeQuery.isLoading) return <Skeleton className="h-64 w-full" />;
  if (collegeQuery.isError || !collegeQuery.data) {
    return <ErrorState title="College not found" onRetry={() => collegeQuery.refetch()} />;
  }

  const col = collegeQuery.data;
  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'programmes', label: 'Programmes Offered' },
    { key: 'offerings', label: 'Annual Offerings' },
    { key: 'intakes', label: 'Sanctioned Intake' },
    { key: 'affiliations', label: 'Affiliations' },
    { key: 'staff', label: 'Assigned Staff' },
  ];

  return (
    <div>
      <div className="mb-3">
        <Link
          to="/colleges"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Colleges
        </Link>
      </div>

      <PageHeader
        title={col.name}
        description={`Code: ${col.collegeCode} · ${col.district}, ${col.state}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                col.status === 'ACTIVE'
                  ? 'success'
                  : col.status === 'INACTIVE' || col.status === 'ARCHIVED'
                    ? 'muted'
                    : 'warning'
              }
            >
              {col.status}
            </Badge>
            {canUpdate && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit College
              </Button>
            )}
            {canChangeStatus && (
              <Button
                variant={col.status === 'ACTIVE' ? 'outline' : 'primary'}
                size="sm"
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate(col.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')
                }
              >
                {col.status === 'ACTIVE' ? (
                  <>
                    <PowerOff className="h-3.5 w-3.5" />
                    Set Inactive
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Set Active
                  </>
                )}
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map((t) => (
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

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Classification &amp; Routes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><strong>College Type:</strong> {col.collegeType?.name || '—'}</p>
              <p><strong>Management:</strong> {col.managementType?.name || '—'}</p>
              <p><strong>Minority Status:</strong> {col.minorityStatus ? `Yes (${col.minorityType?.name || 'Specified'})` : 'No'}</p>
              <p><strong>CAP Participation:</strong> {col.participatesInCap ? 'Yes' : 'No'}</p>
              <p><strong>Management Route:</strong> {col.hasManagementRoute ? 'Enabled' : 'No'}</p>
              <p><strong>Community Route:</strong> {col.hasCommunityRoute ? 'Enabled' : 'No'}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Address &amp; Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{col.addressLine1}{col.addressLine2 ? `, ${col.addressLine2}` : ''}</p>
              <p>{col.district}{col.taluk ? `, ${col.taluk}` : ''} — {col.pinCode}</p>
              <p><strong>Email:</strong> {col.officialEmail}</p>
              <p><strong>Phone:</strong> {col.officialPhone}</p>
              <p><strong>Principal:</strong> {col.principalName || '—'}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'programmes' && (
        <Card>
          <CardContent className="p-4">
            {(coursesQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No programmes mapped yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(coursesQuery.data || []).map((m) => (
                  <li key={m.publicId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-foreground">{m.course.programmeName}</p>
                      <p className="font-mono text-xs text-foreground-muted">{m.course.programmeCode}</p>
                    </div>
                    <Badge variant="primary">{m.course.programmeLevel}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'offerings' && (
        <Card>
          <CardContent className="p-4">
            {(offeringsQuery.data?.items || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No annual offerings configured.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(offeringsQuery.data?.items || []).map((o) => (
                  <li key={o.publicId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{o.course?.programmeName}</p>
                      <p className="text-xs text-foreground-muted">AY: {o.academicYear?.name}</p>
                    </div>
                    <Badge variant={o.offeringStatus === 'ACTIVE' ? 'success' : 'warning'}>
                      {o.offeringStatus}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'intakes' && (
        <Card>
          <CardContent className="p-4">
            {(intakesQuery.data?.items || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No intake records configured.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(intakesQuery.data?.items || []).map((i) => (
                  <li key={i.publicId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{i.offering?.course?.programmeName}</p>
                      <p className="text-xs tabular-nums text-foreground-muted">
                        Sanctioned: {i.sanctionedIntake} + Additional: {i.approvedAdditionalIntake} = Total: {i.effectiveTotalIntake} (v{i.versionNumber})
                      </p>
                    </div>
                    <Badge variant={i.status === 'APPROVED' ? 'success' : 'default'}>
                      {i.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'affiliations' && (
        <Card>
          <CardContent className="p-4">
            {(affiliationsQuery.data?.items || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No affiliations recorded.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(affiliationsQuery.data?.items || []).map((a) => (
                  <li key={a.publicId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{a.referenceNumber} — {a.authority}</p>
                      <p className="text-xs text-foreground-muted">
                        Valid: {a.validFrom} to {a.validTo}
                      </p>
                    </div>
                    <Badge variant={a.verificationStatus === 'VERIFIED' ? 'success' : 'warning'}>
                      {a.verificationStatus}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'staff' && (
        <Card>
          <CardContent className="p-4">
            {(staffQuery.data || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No college portal staff assigned.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(staffQuery.data || []).map((s) => (
                  <li key={s.userPublicId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{s.fullName}</p>
                      <p className="text-xs text-foreground-muted">{s.email || s.mobile}</p>
                    </div>
                    <div className="flex gap-1">
                      {s.isPrimary && <Badge variant="accent">Primary</Badge>}
                      {s.roles.map((r) => (
                        <Badge key={r} variant="primary">{r}</Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <EditCollegeModal
        college={editOpen ? col : null}
        canChangeStatus={canChangeStatus}
        onClose={() => setEditOpen(false)}
      />
    </div>
  );
}
