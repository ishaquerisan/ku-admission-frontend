import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { collegesApi, type LookupItem } from '../api/colleges.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function CollegeClassificationsPage({
  mode,
}: {
  mode: 'college-types' | 'management-types';
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isCollegeType = mode === 'college-types';
  const canManage = hasPermission(
    user,
    isCollegeType
      ? PERMISSIONS.COLLEGE_TYPES_MANAGE
      : PERMISSIONS.MANAGEMENT_TYPES_MANAGE,
  );

  const [open, setOpen] = React.useState(false);
  const [code, setCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');

  const query = useQuery({
    queryKey: [mode],
    queryFn: isCollegeType
      ? collegesApi.listCollegeTypes
      : collegesApi.listManagementTypes,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      isCollegeType
        ? collegesApi.createCollegeType({ code, name, description })
        : collegesApi.createManagementType({ code, name, description }),
    onSuccess: () => {
      toast.success('Classification created.');
      queryClient.invalidateQueries({ queryKey: [mode] });
      setCode('');
      setName('');
      setDescription('');
      setOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: (item: LookupItem) =>
      isCollegeType
        ? collegesApi.updateCollegeType(item.publicId, { isActive: !item.isActive })
        : collegesApi.updateManagementType(item.publicId, { isActive: !item.isActive }),
    onSuccess: () => {
      toast.success('Classification status updated.');
      queryClient.invalidateQueries({ queryKey: [mode] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title={isCollegeType ? 'College Types' : 'Management Types'}
        description={
          isCollegeType
            ? 'Controlled master list of college classifications (Government, Aided, Unaided, etc.).'
            : 'Controlled master list of managing authorities and societies.'
        }
        actions={
          canManage && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add {isCollegeType ? 'College Type' : 'Management Type'}
            </Button>
          )
        }
      />

      <Card>
        {query.isLoading ? (
          <TableSkeleton rows={4} columns={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(query.data || []).map((item) => (
                  <tr key={item.publicId}>
                    <td className="px-4 py-3 font-mono text-xs">{item.code}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{item.name}</td>
                    <td className="px-4 py-3 text-xs text-foreground-muted">
                      {item.description || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={item.isActive ? 'success' : 'muted'}>
                        {item.isActive ? 'Active' : 'Retired'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleMutation.mutate(item)}
                        >
                          {item.isActive ? 'Retire' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Create ${isCollegeType ? 'College Type' : 'Management Type'}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Code"
            placeholder="e.g., AUTONOMOUS"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
          />
          <Input
            label="Name"
            placeholder="Display name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
