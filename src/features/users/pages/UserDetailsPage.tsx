import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../api/users.api';
import { rolesPermissionsApi } from '@/features/roles-permissions/api/roles-permissions.api';
import {
  updateUserSchema,
  type UpdateUserFormValues,
} from '../schemas/user.schema';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS, ROLE_CODES } from '@/constants/permissions';
import { hasPermission, isSuperAdmin } from '@/lib/permissions';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { UserStatusBadge } from '../components/UserStatusBadge';

export function UserDetailsPage() {
  const { publicId = '' } = useParams();
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const canUpdate = hasPermission(currentUser, PERMISSIONS.USERS_UPDATE);
  const canActivate = hasPermission(currentUser, PERMISSIONS.USERS_ACTIVATE);
  const actorIsSuperAdmin = isSuperAdmin(currentUser);

  const [selectedRoles, setSelectedRoles] = React.useState<string[]>([]);
  const [confirmResetOpen, setConfirmResetOpen] = React.useState(false);

  const userQuery = useQuery({
    queryKey: ['users', publicId],
    queryFn: () => usersApi.getById(publicId),
    enabled: Boolean(publicId),
  });

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: rolesPermissionsApi.listRoles,
    enabled: hasPermission(currentUser, PERMISSIONS.ROLES_READ),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
  });

  React.useEffect(() => {
    if (userQuery.data) {
      reset({
        fullName: userQuery.data.fullName,
        email: userQuery.data.email || '',
        mobile: userQuery.data.mobile || '',
      });
      setSelectedRoles(userQuery.data.roles.map((r) => r.code));
    }
  }, [userQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateUserFormValues) =>
      usersApi.update(publicId, {
        fullName: payload.fullName,
        email: payload.email || undefined,
        mobile: payload.mobile || undefined,
      }),
    onSuccess: () => {
      toast.success('User profile updated.');
      queryClient.invalidateQueries({ queryKey: ['users', publicId] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const rolesMutation = useMutation({
    mutationFn: (roleCodes: string[]) =>
      usersApi.assignRoles(publicId, roleCodes),
    onSuccess: () => {
      toast.success('Role assignments updated.');
      queryClient.invalidateQueries({ queryKey: ['users', publicId] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: (status: 'ACTIVE' | 'INACTIVE') =>
      usersApi.updateStatus(publicId, status),
    onSuccess: (updated) => {
      toast.success(`User status set to ${updated.status}.`);
      queryClient.invalidateQueries({ queryKey: ['users', publicId] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: () => usersApi.triggerPasswordReset(publicId),
    onSuccess: () => {
      toast.success('Password reset token generated and audit logged.');
      setConfirmResetOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (userQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <ErrorState
        title="User not found"
        message="Unable to load the requested user account."
        onRetry={() => userQuery.refetch()}
      />
    );
  }

  const targetUser = userQuery.data;
  const assignableRoles = (rolesQuery.data || []).filter(
    (r) => r.isActive && (actorIsSuperAdmin || r.code !== ROLE_CODES.SUPER_ADMIN),
  );

  const toggleRole = (code: string) => {
    setSelectedRoles((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  return (
    <div>
      <div className="mb-3">
        <Link
          to={ROUTE_PATHS.USERS}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>
      </div>

      <PageHeader
        title={targetUser.fullName}
        description={`Account ID: ${targetUser.publicId} · Created ${formatDateTimeIST(targetUser.createdAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <UserStatusBadge status={targetUser.status} />
            {canUpdate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmResetOpen(true)}
              >
                <KeyRound className="h-4 w-4" />
                Trigger Password Reset
              </Button>
            )}
            {canActivate && (
              <Button
                variant={targetUser.status === 'ACTIVE' ? 'danger' : 'accent'}
                size="sm"
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate(
                    targetUser.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                  )
                }
              >
                {targetUser.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>
              Update contact details and display name for this account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((v) => updateMutation.mutate(v))}
              className="space-y-4"
              noValidate
            >
              <Input
                label="Full Name"
                disabled={!canUpdate}
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <Input
                label="Email Address"
                type="email"
                disabled={!canUpdate}
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Mobile Number"
                disabled={!canUpdate}
                error={errors.mobile?.message}
                {...register('mobile')}
              />
              {canUpdate && (
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={!isDirty}
                    loading={updateMutation.isPending}
                  >
                    Save Profile Changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Role Assignments
            </CardTitle>
            <CardDescription>
              Changes take effect immediately on the backend.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              {assignableRoles.map((role) => (
                <label
                  key={role.publicId}
                  className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border p-3 text-sm hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    disabled={!canUpdate}
                    checked={selectedRoles.includes(role.code)}
                    onChange={() => toggleRole(role.code)}
                    className="mt-0.5 h-4 w-4 rounded border-border text-primary"
                  />
                  <span>
                    <span className="font-medium text-foreground">
                      {role.name}
                    </span>
                    <span className="ml-1.5 text-xs text-foreground-muted">
                      ({role.code})
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {canUpdate && (
              <Button
                className="w-full"
                disabled={selectedRoles.length === 0}
                loading={rolesMutation.isPending}
                onClick={() => rolesMutation.mutate(selectedRoles)}
              >
                Update Assigned Roles
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Initiate Password Reset"
        description={`Generate a time-limited password reset token for ${targetUser.fullName}? This action will be recorded in the audit log.`}
        confirmLabel="Initiate Reset"
        variant="primary"
        loading={resetPasswordMutation.isPending}
        onConfirm={() => resetPasswordMutation.mutate()}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
