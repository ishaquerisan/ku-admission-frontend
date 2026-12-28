import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '../api/level3.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function EducationBoardsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.EDUCATION_BOARDS_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.EDUCATION_BOARDS_UPDATE);

  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState(false);
  const [editedCounts, setEditedCounts] = React.useState<Record<string, string>>({});
  const [form, setForm] = React.useState({
    boardCode: '',
    boardName: '',
    boardType: 'STATE',
    country: 'India',
    region: 'Kerala',
    recognitionStatus: 'PENDING_VERIFICATION',
    isRecognisedForAdmission: false,
    status: 'DRAFT',
    maximumSubjectCount: 6,
    officialReference: '',
  });

  const query = useQuery({
    queryKey: ['education-boards', { page }],
    queryFn: () => level3Api.listBoards({ page, limit: 20 }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      level3Api.createBoard({
        ...form,
        maximumSubjectCount: Number(form.maximumSubjectCount) || 6,
      }),
    onSuccess: () => {
      toast.success('Education board added.');
      queryClient.invalidateQueries({ queryKey: ['education-boards'] });
      setOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateMaxSubjectsMutation = useMutation({
    mutationFn: ({ publicId, maximumSubjectCount }: { publicId: string; maximumSubjectCount: number }) =>
      level3Api.updateBoard(publicId, { maximumSubjectCount }),
    onSuccess: (_, vars) => {
      toast.success('Maximum subject count updated.');
      setEditedCounts((prev) => {
        const next = { ...prev };
        delete next[vars.publicId];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['education-boards'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Education Boards"
        description="Configure qualifying examination boards and their university recognition status."
        actions={
          canCreate && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Board
            </Button>
          )
        }
      />

      <Card>
        {query.isLoading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Board</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Max Subjects</th>
                    <th className="px-4 py-3">Recognition</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(query.data?.items || []).map((b) => {
                    const draftCount =
                      editedCounts[b.publicId] ?? String(b.maximumSubjectCount ?? 6);
                    const isDirty =
                      editedCounts[b.publicId] !== undefined &&
                      Number(editedCounts[b.publicId]) !== Number(b.maximumSubjectCount);

                    return (
                      <tr key={b.publicId}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{b.boardName}</p>
                          <p className="font-mono text-xs text-foreground-muted">{b.boardCode}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">{b.boardType}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={draftCount}
                              disabled={!canUpdate}
                              onChange={(e) =>
                                setEditedCounts((prev) => ({
                                  ...prev,
                                  [b.publicId]: e.target.value,
                                }))
                              }
                              className="h-8 w-20 rounded-md border border-border bg-surface px-2 text-sm font-semibold tabular-nums text-primary focus:border-primary focus:outline-none"
                            />
                            {canUpdate && isDirty && (
                              <Button
                                size="sm"
                                loading={updateMaxSubjectsMutation.isPending}
                                onClick={() =>
                                  updateMaxSubjectsMutation.mutate({
                                    publicId: b.publicId,
                                    maximumSubjectCount: Number(draftCount),
                                  })
                                }
                              >
                                <Save className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={b.isRecognisedForAdmission ? 'success' : 'warning'}>
                            {b.recognitionStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={b.status === 'ACTIVE' ? 'success' : 'muted'}>
                            {b.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={query.data?.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Education Board">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Board Code"
            placeholder="e.g., TAMIL_NADU_HSE"
            value={form.boardCode}
            onChange={(e) => setForm({ ...form, boardCode: e.target.value.toUpperCase() })}
            required
          />
          <Input
            label="Board Name"
            value={form.boardName}
            onChange={(e) => setForm({ ...form, boardName: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Board Type"
              value={form.boardType}
              onChange={(e) => setForm({ ...form, boardType: e.target.value })}
            >
              <option value="STATE">State</option>
              <option value="CENTRAL">Central</option>
              <option value="NATIONAL_OPEN">National / Open</option>
              <option value="INTERNATIONAL">International</option>
              <option value="OTHER">Other</option>
            </Select>
            <Select
              label="Recognition Status"
              value={form.recognitionStatus}
              onChange={(e) => setForm({ ...form, recognitionStatus: e.target.value })}
            >
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="RECOGNISED">Recognised</option>
              <option value="EQUIVALENCY_REQUIRED">Equivalency Required</option>
              <option value="NOT_RECOGNISED">Not Recognised</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isRecognisedForAdmission}
              onChange={(e) =>
                setForm({ ...form, isRecognisedForAdmission: e.target.checked })
              }
            />
            Recognised for Admission (visible in student-facing selector when ACTIVE)
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Maximum Subject Count"
              type="number"
              min={1}
              max={20}
              value={form.maximumSubjectCount}
              onChange={(e) =>
                setForm({ ...form, maximumSubjectCount: Number(e.target.value) })
              }
              required
            />
            <Input
              label="Official Reference"
              value={form.officialReference}
              onChange={(e) => setForm({ ...form, officialReference: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Board
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
