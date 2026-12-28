import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import {
  rolesPermissionsApi,
  type PermissionItem,
} from '../api/roles-permissions.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS, ROLE_CODES } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

export function RoleDetailsPage() {
  const { publicId = '' } = useParams();
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const canAssign = hasPermission(user, PERMISSIONS.ROLES_ASSIGN_PERMISSIONS);

  const [selectedCodes, setSelectedCodes] = React.useState<string[]>([]);
  const [confirmSaveOpen, setConfirmSaveOpen] = React.useState(false);

  const roleQuery = useQuery({
    queryKey: ['roles', publicId],
    queryFn: () => rolesPermissionsApi.getRole(publicId),
    enabled: Boolean(publicId),
  });

  const permissionsQuery = useQuery({
    queryKey: ['permissions'],
    queryFn: rolesPermissionsApi.listPermissions,
  });

  React.useEffect(() => {
    if (roleQuery.data) {
      setSelectedCodes(roleQuery.data.permissions.map((p) => p.code));
    }
  }, [roleQuery.data]);

  const savePermissionsMutation = useMutation({
    mutationFn: (codes: string[]) =>
      rolesPermissionsApi.assignRolePermissions(publicId, codes),
    onSuccess: async () => {
      toast.success('Role permissions saved and enforced on backend.');
      queryClient.invalidateQueries({ queryKey: ['roles', publicId] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      await refreshUser();
      setConfirmSaveOpen(false);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
      setConfirmSaveOpen(false);
    },
  });

  if (roleQuery.isLoading || permissionsQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (roleQuery.isError || !roleQuery.data) {
    return (
      <ErrorState
        title="Role not found"
        onRetry={() => roleQuery.refetch()}
      />
    );
  }

  const role = roleQuery.data;
  const allPermissions = permissionsQuery.data || [];

  const grouped = allPermissions.reduce<Record<string, PermissionItem[]>>(
    (acc, perm) => {
      if (!acc[perm.module]) acc[perm.module] = [];
      acc[perm.module].push(perm);
      return acc;
    },
    {},
  );

  const togglePermission = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const isHighPrivilege =
    role.code === ROLE_CODES.SUPER_ADMIN ||
    role.code === ROLE_CODES.UNIVERSITY_ADMIN;

  const handleSaveClick = () => {
    if (isHighPrivilege) {
      setConfirmSaveOpen(true);
    } else {
      savePermissionsMutation.mutate(selectedCodes);
    }
  };

  return (
    <div>
      <div className="mb-3">
        <Link
          to={ROUTE_PATHS.ROLES}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Roles
        </Link>
      </div>

      <PageHeader
        title={role.name}
        description={
          role.description || `Role Code: ${role.code} · ${role.userCount} assigned user(s)`
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={role.isSystemRole ? 'primary' : 'default'}>
              {role.isSystemRole ? 'System Role' : 'Custom Role'}
            </Badge>
            {canAssign && (
              <Button
                onClick={handleSaveClick}
                loading={savePermissionsMutation.isPending}
              >
                Save Permissions ({selectedCodes.length})
              </Button>
            )}
          </div>
        }
      />

      {isHighPrivilege && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
          <div>
            <p className="font-semibold">High-Privilege Role</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Modifying permissions for {role.name} immediately changes backend
              authorization for all assigned administrators. Essential
              SUPER_ADMIN safeguards cannot be removed.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Object.entries(grouped).map(([moduleName, perms]) => (
          <Card key={moduleName}>
            <CardHeader className="py-3.5">
              <CardTitle className="text-sm capitalize">
                {moduleName.replace(/_/g, ' ')}
              </CardTitle>
              <CardDescription className="text-xs">
                {perms.filter((p) => selectedCodes.includes(p.code)).length} of{' '}
                {perms.length} enabled
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {perms.map((perm) => (
                <label
                  key={perm.publicId}
                  className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border/70 p-2.5 text-sm hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    disabled={!canAssign}
                    checked={selectedCodes.includes(perm.code)}
                    onChange={() => togglePermission(perm.code)}
                    className="mt-0.5 h-4 w-4 rounded border-border text-primary"
                  />
                  <span>
                    <span className="font-medium text-foreground">
                      {perm.name}
                    </span>
                    <code className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-foreground-muted">
                      {perm.code}
                    </code>
                    {perm.description && (
                      <span className="mt-0.5 block text-xs text-foreground-muted">
                        {perm.description}
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={confirmSaveOpen}
        title={`Confirm Permission Update for ${role.name}`}
        description="You are modifying a high-privilege administrative role. Changes take effect immediately for all users holding this role and are recorded in the audit log."
        confirmLabel="Apply Permission Changes"
        variant="primary"
        loading={savePermissionsMutation.isPending}
        onConfirm={() => savePermissionsMutation.mutate(selectedCodes)}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
}
