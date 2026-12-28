import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Save, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { systemSettingsApi } from '../api/system-settings.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission, isSuperAdmin } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export function SystemSettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canUpdate = hasPermission(user, PERMISSIONS.SYSTEM_SETTINGS_UPDATE);
  const actorIsSuperAdmin = isSuperAdmin(user);

  const settingsQuery = useQuery({
    queryKey: ['system-settings'],
    queryFn: systemSettingsApi.list,
  });

  const [values, setValues] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (settingsQuery.data) {
      const next: Record<string, string> = {};
      for (const item of settingsQuery.data) {
        next[item.key] = item.value;
      }
      setValues(next);
    }
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = (settingsQuery.data || [])
        .filter((item) => !item.superAdminOnly || actorIsSuperAdmin)
        .map((item) => ({
          key: item.key,
          value: values[item.key] ?? item.value,
        }));
      return systemSettingsApi.updateMany(payload);
    },
    onSuccess: () => {
      toast.success('System settings saved successfully.');
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (settingsQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (settingsQuery.isError) {
    return (
      <ErrorState
        message="Unable to load system settings."
        onRetry={() => settingsQuery.refetch()}
      />
    );
  }

  const maintenanceEnabled = values.maintenance_mode === 'true';

  const setVal = (key: string, val: string) =>
    setValues((prev) => ({ ...prev, [key]: val }));

  return (
    <div>
      <PageHeader
        title="System Settings"
        description="Configure foundational portal identity, helpdesk details, display defaults, and maintenance controls."
        actions={
          canUpdate && (
            <Button
              onClick={() => saveMutation.mutate()}
              loading={saveMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-primary" />
              General Portal &amp; Contact Details
            </CardTitle>
            <CardDescription>
              Displayed across authentication pages, headers, and public support notices.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="University Display Name"
              disabled={!canUpdate}
              value={values.university_display_name || ''}
              onChange={(e) => setVal('university_display_name', e.target.value)}
            />
            <Input
              label="Portal Title"
              disabled={!canUpdate}
              value={values.portal_title || ''}
              onChange={(e) => setVal('portal_title', e.target.value)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Support Email"
                type="email"
                disabled={!canUpdate}
                value={values.support_email || ''}
                onChange={(e) => setVal('support_email', e.target.value)}
              />
              <Input
                label="Support Phone"
                disabled={!canUpdate}
                value={values.support_phone || ''}
                onChange={(e) => setVal('support_phone', e.target.value)}
              />
            </div>
            <Input
              label="Logo Asset Path"
              disabled={!canUpdate}
              helperText="Relative public path or configured static asset URL."
              value={values.logo_asset_path || ''}
              onChange={(e) => setVal('logo_asset_path', e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="public-help-text"
                className="block text-sm font-medium text-foreground"
              >
                Public Help / Contact Text
              </label>
              <textarea
                id="public-help-text"
                rows={3}
                disabled={!canUpdate}
                value={values.public_help_text || ''}
                onChange={(e) => setVal('public_help_text', e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50"
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Locale &amp; Display Defaults</CardTitle>
              <CardDescription>
                Timestamps are stored in UTC and formatted using this timezone.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Default Timezone"
                disabled={!canUpdate}
                value={values.default_timezone || 'Asia/Kolkata'}
                onChange={(e) => setVal('default_timezone', e.target.value)}
              />
              <Input
                label="Date Display Format"
                disabled={!canUpdate}
                value={values.date_display_format || 'dd MMM yyyy'}
                onChange={(e) => setVal('date_display_format', e.target.value)}
              />
            </CardContent>
          </Card>

          <Card className={maintenanceEnabled ? 'border-amber-300' : undefined}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-status-warning" />
                  Maintenance Mode
                </CardTitle>
                <Badge variant={maintenanceEnabled ? 'warning' : 'success'}>
                  {maintenanceEnabled ? 'Enabled' : 'Normal Operation'}
                </Badge>
              </div>
              <CardDescription>
                Restricted to Super Administrators only.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label className="flex cursor-pointer items-center justify-between rounded-md border border-border p-3 text-sm">
                <div>
                  <p className="font-medium text-foreground">
                    Enable Maintenance Banner &amp; Flag
                  </p>
                  <p className="text-xs text-foreground-muted">
                    Signals scheduled maintenance to portal clients.
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canUpdate || !actorIsSuperAdmin}
                  checked={maintenanceEnabled}
                  onChange={(e) =>
                    setVal('maintenance_mode', e.target.checked ? 'true' : 'false')
                  }
                  className="h-4 w-4 rounded border-border text-primary"
                />
              </label>
              {!actorIsSuperAdmin && (
                <p className="mt-2 text-xs text-foreground-muted">
                  Only a Super Administrator can toggle maintenance mode.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
