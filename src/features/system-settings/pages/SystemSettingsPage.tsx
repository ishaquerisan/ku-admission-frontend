import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Lock, Save, Settings, ShieldCheck } from 'lucide-react';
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
      queryClient.invalidateQueries({ queryKey: ['system-settings', 'public'] });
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

  const portalControlCards = [
    {
      key: 'student_profile_edit_allowed',
      title: 'Student Application / Profile Edit',
      description:
        'When OFF, students can view their application details in read-only mode (not clickable / locked).',
    },
    {
      key: 'student_option_change_allowed',
      title: 'Student College-Course Option Change',
      description:
        'When OFF, students can view selected college-course options read-only and cannot add, remove, or reorder.',
    },
    {
      key: 'student_correction_request_allowed',
      title: 'Student Correction Requests',
      description:
        'When OFF, students can view existing correction requests read-only and cannot submit new ones.',
    },
    {
      key: 'allotment_fee_payment_open',
      title: 'Allotment Fee Payment Window',
      description:
        'When OFF, students can view allotment details read-only and cannot initiate university fee payment.',
    },
    {
      key: 'college_admission_open',
      title: 'College Admission & Joining Window',
      description:
        'When OFF (Closed), colleges can view allotted/admitted student details read-only — reporting, verification & joining buttons are disabled.',
    },
    {
      key: 'final_admitted_verification_open',
      title: 'Final Admitted Students Verification Window',
      description:
        'When OFF (Closed), colleges can view their final admitted student list (Allotment, Spot & Quota) read-only and cannot verify currently-studying status or submit final verification.',
    },
    {
      key: 'college_spot_admission_open',
      title: 'College Spot Admission Window',
      description:
        'When OFF (Closed), colleges can view spot admission vacancies read-only and cannot execute spot allocations.',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Portal Controls"
        description="Control student editing, college-course option changes, college admission windows, and foundational portal settings."
        actions={
          canUpdate && (
            <Button
              onClick={() => saveMutation.mutate()}
              loading={saveMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Save All Settings
            </Button>
          )
        }
      />

      {/* Super Admin Portal & Admission Controls */}
      <Card className="border-primary/20">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Super Admin Portal &amp; Admission Window Controls
            </CardTitle>
            <CardDescription>
              Toggle any feature ON (Allowed / Open) or OFF (Closed — details remain visible in read-only mode, actions are not clickable). Click <strong>Save All Settings</strong> to apply.
            </CardDescription>
          </div>
          {!actorIsSuperAdmin && (
            <Badge variant="warning">
              <Lock className="mr-1 h-3 w-3" /> Super Admin Only
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {portalControlCards.map((ctrl) => {
              const isOpen = (values[ctrl.key] ?? 'true') !== 'false';
              return (
                <label
                  key={ctrl.key}
                  className={`flex cursor-pointer flex-col justify-between gap-3 rounded-xl border p-4 transition-all ${
                    isOpen
                      ? 'border-emerald-200 bg-emerald-50/35 hover:border-emerald-300'
                      : 'border-red-200 bg-red-50/45 hover:border-red-300'
                  } ${!canUpdate || !actorIsSuperAdmin ? 'cursor-not-allowed opacity-75' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{ctrl.title}</p>
                    <Badge variant={isOpen ? 'success' : 'danger'}>
                      {isOpen ? 'OPEN' : 'CLOSED'}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{ctrl.description}</p>
                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs font-semibold">
                    <span className={isOpen ? 'text-emerald-800' : 'text-red-700'}>
                      {isOpen ? 'Allowed / Active' : 'Locked (Read-Only View)'}
                    </span>
                    <input
                      type="checkbox"
                      disabled={!canUpdate || !actorIsSuperAdmin}
                      checked={isOpen}
                      onChange={(e) => setVal(ctrl.key, e.target.checked ? 'true' : 'false')}
                      className="h-4 w-4 rounded border-slate-300 text-accent focus:ring-accent"
                    />
                  </div>
                </label>
              );
            })}
          </div>
        </CardContent>
      </Card>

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
