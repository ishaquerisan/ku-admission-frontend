import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building, Save } from 'lucide-react';
import { toast } from 'sonner';
import { universitiesApi, type UniversityProfile } from '../api/universities.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function UniversityProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canUpdate = hasPermission(user, PERMISSIONS.UNIVERSITY_PROFILE_UPDATE);

  const profileQuery = useQuery({
    queryKey: ['university-profile'],
    queryFn: universitiesApi.getProfile,
  });

  const [form, setForm] = React.useState<Partial<UniversityProfile>>({});

  React.useEffect(() => {
    if (profileQuery.data) {
      setForm(profileQuery.data);
    }
  }, [profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () =>
      universitiesApi.updateProfile({
        universityName: form.universityName,
        shortName: form.shortName,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2 ?? undefined,
        district: form.district,
        state: form.state,
        country: form.country,
        pinCode: form.pinCode ?? undefined,
        officialEmail: form.officialEmail,
        officialPhone: form.officialPhone,
        website: form.website ?? undefined,
        logoFileReference: form.logoFileReference ?? undefined,
      }),
    onSuccess: () => {
      toast.success('University profile saved.');
      queryClient.invalidateQueries({ queryKey: ['university-profile'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (profileQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ErrorState
        title="University profile unavailable"
        onRetry={() => profileQuery.refetch()}
      />
    );
  }

  const setField = (key: keyof UniversityProfile, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div>
      <PageHeader
        title="University Profile"
        description="Authoritative institutional identity for Kannur University."
        actions={
          canUpdate && (
            <Button
              onClick={() => updateMutation.mutate()}
              loading={updateMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-4 w-4 text-primary" />
            Institutional Identity &amp; Official Contact
          </CardTitle>
          <CardDescription>
            University Code: <span className="font-mono">{profileQuery.data.universityCode}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="University Name"
            disabled={!canUpdate}
            value={form.universityName || ''}
            onChange={(e) => setField('universityName', e.target.value)}
          />
          <Input
            label="Short Name"
            disabled={!canUpdate}
            value={form.shortName || ''}
            onChange={(e) => setField('shortName', e.target.value)}
          />
          <Input
            label="Address Line 1"
            disabled={!canUpdate}
            value={form.addressLine1 || ''}
            onChange={(e) => setField('addressLine1', e.target.value)}
          />
          <Input
            label="Address Line 2"
            disabled={!canUpdate}
            value={form.addressLine2 || ''}
            onChange={(e) => setField('addressLine2', e.target.value)}
          />
          <Input
            label="District"
            disabled={!canUpdate}
            value={form.district || ''}
            onChange={(e) => setField('district', e.target.value)}
          />
          <Input
            label="PIN Code"
            disabled={!canUpdate}
            value={form.pinCode || ''}
            onChange={(e) => setField('pinCode', e.target.value)}
          />
          <Input
            label="State"
            disabled={!canUpdate}
            value={form.state || ''}
            onChange={(e) => setField('state', e.target.value)}
          />
          <Input
            label="Country"
            disabled={!canUpdate}
            value={form.country || ''}
            onChange={(e) => setField('country', e.target.value)}
          />
          <Input
            label="Official Email"
            type="email"
            disabled={!canUpdate}
            value={form.officialEmail || ''}
            onChange={(e) => setField('officialEmail', e.target.value)}
          />
          <Input
            label="Official Phone"
            disabled={!canUpdate}
            value={form.officialPhone || ''}
            onChange={(e) => setField('officialPhone', e.target.value)}
          />
          <Input
            label="Official Website"
            disabled={!canUpdate}
            value={form.website || ''}
            onChange={(e) => setField('website', e.target.value)}
          />
          <Input
            label="Logo Asset Reference"
            disabled={!canUpdate}
            value={form.logoFileReference || ''}
            onChange={(e) => setField('logoFileReference', e.target.value)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
