import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { authApi } from '../api/auth.api';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../schemas/auth.schema';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { extractErrorMessage } from '@/lib/utils';
import { formatDateTimeIST } from '@/lib/formatters';
import { PageHeader } from '@/components/common/PageHeader';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

export function ProfilePage() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [confirmLogoutAll, setConfirmLogoutAll] = React.useState(false);
  const [revokingAll, setRevokingAll] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password changed. Please sign in again.');
      reset();
      await logout();
      navigate(ROUTE_PATHS.LOGIN, { replace: true });
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const handleLogoutAll = async () => {
    setRevokingAll(true);
    try {
      await logoutAll();
      toast.success('All active sessions have been revoked.');
      navigate(ROUTE_PATHS.LOGIN, { replace: true });
    } finally {
      setRevokingAll(false);
      setConfirmLogoutAll(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Profile & Security"
        description="Review your account identity, assigned roles, and manage password and active sessions."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Account Identity
            </CardTitle>
            <CardDescription>
              Read-only summary of your authenticated account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                Full Name
              </p>
              <p className="mt-0.5 font-medium text-foreground">
                {user?.fullName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                Email Address
              </p>
              <p className="mt-0.5 text-foreground">{user?.email || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                Mobile Number
              </p>
              <p className="mt-0.5 text-foreground">{user?.mobile || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
                Last Login (IST)
              </p>
              <p className="mt-0.5 tabular-nums text-foreground">
                {formatDateTimeIST(user?.lastLoginAt)}
              </p>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-foreground-muted">
                Assigned Roles
              </p>
              <div className="flex flex-wrap gap-1.5">
                {user?.roles.map((r) => (
                  <Badge key={r.publicId} variant="primary">
                    {r.name}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmLogoutAll(true)}
                className="text-status-danger hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign Out From All Devices
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Change Password
            </CardTitle>
            <CardDescription>
              Changing your password immediately revokes all existing sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onChangePassword)}
              className="max-w-md space-y-4"
              noValidate
            >
              <Input
                label="Current Password"
                type="password"
                autoComplete="current-password"
                error={errors.currentPassword?.message}
                {...register('currentPassword')}
              />
              <Input
                label="New Password"
                type="password"
                autoComplete="new-password"
                helperText="Use at least 10 characters with letters, numbers, and symbols."
                error={errors.newPassword?.message}
                {...register('newPassword')}
              />
              <Input
                label="Confirm New Password"
                type="password"
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
              <div className="pt-2">
                <Button type="submit" loading={isSubmitting}>
                  Update Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmLogoutAll}
        title="Sign Out From All Devices"
        description="This will immediately revoke every active refresh session for your account across all browsers and devices."
        confirmLabel="Revoke All Sessions"
        variant="danger"
        loading={revokingAll}
        onConfirm={handleLogoutAll}
        onCancel={() => setConfirmLogoutAll(false)}
      />
    </div>
  );
}
