import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '@/features/education-boards/api/level3.api';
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

export function AcademicStreamsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission(user, PERMISSIONS.ACADEMIC_STREAMS_MANAGE);

  const [open, setOpen] = React.useState(false);
  const [streamCode, setStreamCode] = React.useState('');
  const [streamName, setStreamName] = React.useState('');
  const [description, setDescription] = React.useState('');

  const query = useQuery({
    queryKey: ['academic-streams'],
    queryFn: level3Api.listStreams,
  });

  const createMutation = useMutation({
    mutationFn: () => level3Api.createStream({ streamCode, streamName, description }),
    onSuccess: () => {
      toast.success('Academic stream created.');
      queryClient.invalidateQueries({ queryKey: ['academic-streams'] });
      setStreamCode('');
      setStreamName('');
      setDescription('');
      setOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Academic Streams"
        description="Common stream master (Science, Commerce, Humanities, Vocational) mapped to board schemes."
        actions={
          canManage && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Stream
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
                  <th className="px-4 py-3">Stream Name</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(query.data || []).map((s) => (
                  <tr key={s.publicId}>
                    <td className="px-4 py-3 font-mono text-xs">{s.streamCode}</td>
                    <td className="px-4 py-3 font-medium">{s.streamName}</td>
                    <td className="px-4 py-3">
                      <Badge variant={s.isActive ? 'success' : 'muted'}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Academic Stream">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Stream Code"
            value={streamCode}
            onChange={(e) => setStreamCode(e.target.value.toUpperCase())}
            required
          />
          <Input
            label="Stream Name"
            value={streamName}
            onChange={(e) => setStreamName(e.target.value)}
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
