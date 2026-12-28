import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { rolesPermissionsApi } from '../api/roles-permissions.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function RolesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.ROLES_CREATE);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [code, setCode] = React.useState('');
  const [description, setDescription] = React.useState('');

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: rolesPermissionsApi.listRoles,
  });

  const createMutation = useMutation({
    mutationFn: rolesPermissionsApi.createRole,
    onSuccess: () => {
      toast.success('Custom role created successfully.');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setName('');
      setCode('');
      setDescription('');
      setCreateOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      toast.error('Role name and code are required.');
      return;
    }
    createMutation.mutate({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim() || undefined,
    });
  };

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        description="Manage access control templates and configure module-level permission matrices."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Role
            </Button>
          )
        }
      />

      <Card>
        {rolesQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : rolesQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message="Unable to load roles."
              onRetry={() => rolesQuery.refetch()}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Permissions</th>
                  <th className="px-4 py-3">Assigned Users</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(rolesQuery.data || []).map((role) => (
                  <tr key={role.publicId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <div>
                          <Link
                            to={`/roles/${role.publicId}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {role.name}
                          </Link>
                          <p className="text-xs text-foreground-muted">
                            {role.code}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={role.isSystemRole ? 'primary' : 'default'}>
                        {role.isSystemRole ? 'System' : 'Custom'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-foreground">
                      {role.permissionCount}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-foreground">
                      {role.userCount}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={role.isActive ? 'success' : 'muted'}>
                        {role.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/roles/${role.publicId}`}>
                        <Button variant="outline" size="sm">
                          Manage Matrix
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Role"
        description="Define a new role code. You can assign permissions immediately after creation."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Role Name"
            placeholder="e.g., Admission Auditor"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Role Code"
            placeholder="e.g., ADMISSION_AUDITOR"
            helperText="Uppercase letters, numbers, and underscores only."
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
          />
          <Input
            label="Description"
            placeholder="Briefly explain the responsibilities of this role."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Role
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
