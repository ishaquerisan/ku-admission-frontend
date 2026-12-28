import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Users as UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi, type UserListItem } from '../api/users.api';
import { rolesPermissionsApi } from '@/features/roles-permissions/api/roles-permissions.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { UserStatusBadge } from '../components/UserStatusBadge';
import { CreateUserDrawer } from '../components/CreateUserDrawer';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState('');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [statusTarget, setStatusTarget] = React.useState<UserListItem | null>(
    null,
  );

  const canCreate = hasPermission(currentUser, PERMISSIONS.USERS_CREATE);
  const canActivate = hasPermission(currentUser, PERMISSIONS.USERS_ACTIVATE);

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: rolesPermissionsApi.listRoles,
    enabled: hasPermission(currentUser, PERMISSIONS.ROLES_READ),
  });

  const usersQuery = useQuery({
    queryKey: ['users', { page, search, status: statusFilter, role: roleFilter }],
    queryFn: () =>
      usersApi.list({
        page,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        role: roleFilter || undefined,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      publicId,
      status,
    }: {
      publicId: string;
      status: 'ACTIVE' | 'INACTIVE';
    }) => usersApi.updateStatus(publicId, status),
    onSuccess: (updated) => {
      toast.success(
        `${updated.fullName} is now ${updated.status.toLowerCase()}.`,
      );
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setStatusTarget(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });

  return (
    <div>
      <PageHeader
        title="Users"
        description="Manage university administrators, section staff, college accounts, and role assignments."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create User
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, or mobile..."
              className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="LOCKED">Locked</option>
              <option value="PENDING">Pending</option>
            </select>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">All Roles</option>
              {(rolesQuery.data || []).map((role) => (
                <option key={role.publicId} value={role.code}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {usersQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : usersQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message="Could not load user accounts."
              onRetry={() => usersQuery.refetch()}
            />
          </div>
        ) : !usersQuery.data || usersQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<UsersIcon className="h-5 w-5" />}
              title="No users match your criteria"
              description="Adjust your search or filters, or create a new authorized user account."
              action={
                canCreate && (
                  <Button size="sm" onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create User
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Roles</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Login (IST)</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {usersQuery.data.items.map((u) => (
                    <tr key={u.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          to={`/users/${u.publicId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {u.fullName}
                        </Link>
                        <p className="text-xs text-foreground-muted">
                          {u.email || u.mobile || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <Badge key={r.publicId} variant="primary">
                              {r.name}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <UserStatusBadge status={u.status} />
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-foreground-muted">
                        {formatDateTimeIST(u.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Link to={`/users/${u.publicId}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                          {canActivate && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setStatusTarget(u)}
                              className={
                                u.status === 'ACTIVE'
                                  ? 'text-status-danger hover:bg-red-50'
                                  : 'text-status-success hover:bg-emerald-50'
                              }
                            >
                              {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              meta={usersQuery.data.meta}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </Card>

      <CreateUserDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        roles={rolesQuery.data || []}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'ACTIVE'
            ? 'Deactivate User Account'
            : 'Activate User Account'
        }
        description={
          statusTarget?.status === 'ACTIVE'
            ? `Deactivating ${statusTarget?.fullName} will immediately revoke their active sessions and block sign-in.`
            : `Activating ${statusTarget?.fullName} will restore their portal access according to their assigned roles.`
        }
        confirmLabel={
          statusTarget?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'
        }
        variant={statusTarget?.status === 'ACTIVE' ? 'danger' : 'accent'}
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (!statusTarget) return;
          statusMutation.mutate({
            publicId: statusTarget.publicId,
            status: statusTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
          });
        }}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
