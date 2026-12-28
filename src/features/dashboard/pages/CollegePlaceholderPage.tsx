import { useQuery } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import {
  affiliationsApi,
  collegeCoursesApi,
  courseIntakesApi,
} from '@/features/college-courses/api/college-courses.api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export function CollegePlaceholderPage() {
  const collegesQuery = useQuery({
    queryKey: ['college-portal', 'my-colleges'],
    queryFn: () => collegesApi.list({ page: 1, limit: 10 }),
  });

  const assignedCollege = collegesQuery.data?.items[0];

  const offeringsQuery = useQuery({
    queryKey: ['college-portal', 'offerings', assignedCollege?.publicId],
    queryFn: () =>
      collegeCoursesApi.listOfferings({
        collegePublicId: assignedCollege!.publicId,
        limit: 50,
      }),
    enabled: Boolean(assignedCollege?.publicId),
  });

  const intakesQuery = useQuery({
    queryKey: ['college-portal', 'intakes', assignedCollege?.publicId],
    queryFn: () =>
      courseIntakesApi.list({
        collegePublicId: assignedCollege!.publicId,
        limit: 50,
      }),
    enabled: Boolean(assignedCollege?.publicId),
  });

  const affiliationsQuery = useQuery({
    queryKey: ['college-portal', 'affiliations', assignedCollege?.publicId],
    queryFn: () =>
      affiliationsApi.list({
        collegePublicId: assignedCollege!.publicId,
        limit: 50,
      }),
    enabled: Boolean(assignedCollege?.publicId),
  });

  if (collegesQuery.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!assignedCollege) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">
            No College Assigned Yet
          </h1>
          <p className="mt-2 max-w-lg text-sm text-foreground-muted">
            Your college portal account has not been linked to an affiliated
            college yet. Please contact the Kannur University Admission Section.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{assignedCollege.name}</CardTitle>
            <p className="mt-1 text-xs text-foreground-muted">
              Code: {assignedCollege.collegeCode} · {assignedCollege.district},{' '}
              {assignedCollege.state}
            </p>
          </div>
          <Badge variant={assignedCollege.status === 'ACTIVE' ? 'success' : 'warning'}>
            {assignedCollege.status}
          </Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-foreground-muted">College Type</p>
            <p className="font-medium">{assignedCollege.collegeType?.name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">Official Contact</p>
            <p className="font-medium">{assignedCollege.officialEmail}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">CAP Participation</p>
            <p className="font-medium">
              {assignedCollege.participatesInCap ? 'Enabled' : 'Disabled'}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Annual Offerings ({offeringsQuery.data?.items.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {(offeringsQuery.data?.items || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No offerings configured.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(offeringsQuery.data?.items || []).map((o) => (
                  <li key={o.publicId} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium">{o.course?.programmeName}</p>
                      <p className="text-xs text-foreground-muted">{o.academicYear?.name}</p>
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

        <Card>
          <CardHeader>
            <CardTitle>Sanctioned Intakes ({intakesQuery.data?.items.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {(intakesQuery.data?.items || []).length === 0 ? (
              <p className="text-sm text-foreground-muted">No intakes recorded.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(intakesQuery.data?.items || []).map((i) => (
                  <li key={i.publicId} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium">{i.offering?.course?.programmeName}</p>
                      <p className="text-xs tabular-nums text-foreground-muted">
                        Sanctioned: {i.sanctionedIntake} · Additional: +{i.approvedAdditionalIntake} · Total: {i.effectiveTotalIntake}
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
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Affiliations ({affiliationsQuery.data?.items.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {(affiliationsQuery.data?.items || []).length === 0 ? (
            <p className="text-sm text-foreground-muted">No affiliation orders recorded.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {(affiliationsQuery.data?.items || []).map((a) => (
                <li key={a.publicId} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-medium">{a.referenceNumber} — {a.authority}</p>
                    <p className="text-xs text-foreground-muted">Valid {a.validFrom} to {a.validTo}</p>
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
    </div>
  );
}
