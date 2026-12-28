import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '../api/level3.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function ExaminationSchemesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.EXAMINATION_SCHEMES_CREATE);
  const canSubmit = hasPermission(user, PERMISSIONS.EXAMINATION_SCHEMES_SUBMIT);
  const canApprove = hasPermission(user, PERMISSIONS.EXAMINATION_SCHEMES_APPROVE);
  const canActivate = hasPermission(user, PERMISSIONS.EXAMINATION_SCHEMES_ACTIVATE);
  const canRetire = hasPermission(user, PERMISSIONS.EXAMINATION_SCHEMES_RETIRE);

  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    boardPublicId: '',
    schemeCode: '',
    schemeName: '',
    examinationType: 'Higher Secondary',
    examYearFrom: 2024,
    examYearTo: 2027,
    effectiveFrom: '2025-05-01',
    officialReference: '',
  });

  const boardsQuery = useQuery({
    queryKey: ['education-boards', 'all'],
    queryFn: () => level3Api.listBoards({ page: 1, limit: 100 }),
  });

  const schemesQuery = useQuery({
    queryKey: ['examination-schemes'],
    queryFn: () => level3Api.listSchemes({ page: 1, limit: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: () => level3Api.createScheme(form),
    onSuccess: () => {
      toast.success('Examination scheme version created.');
      queryClient.invalidateQueries({ queryKey: ['examination-schemes'] });
      setOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      publicId,
      action,
    }: {
      publicId: string;
      action: 'submit' | 'approve' | 'activate' | 'retire';
    }) => level3Api.transitionScheme(publicId, action),
    onSuccess: () => {
      toast.success('Scheme lifecycle updated.');
      queryClient.invalidateQueries({ queryKey: ['examination-schemes'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Examination Schemes"
        description="Versioned exam-year schemes per board. Only APPROVED & ACTIVE schemes are exposed to student registration."
        actions={
          canCreate && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New Scheme Version
            </Button>
          )
        }
      />

      <Card>
        {schemesQuery.isLoading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : !schemesQuery.data || schemesQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No examination schemes configured"
              description="Create a versioned scheme for a recognised board to map streams and subject maximum marks."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Scheme &amp; Board</th>
                  <th className="px-4 py-3">Exam Years</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Approval / Status</th>
                  <th className="px-4 py-3 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {schemesQuery.data.items.map((s) => (
                  <tr key={s.publicId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{s.schemeName}</p>
                      <p className="text-xs text-foreground-muted">
                        {s.board?.boardName} · <span className="font-mono">{s.schemeCode}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {s.examYearFrom} – {s.examYearTo ?? 'Present'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">v{s.versionNumber}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Badge variant={s.approvalStatus === 'APPROVED' ? 'success' : 'warning'}>
                          {s.approvalStatus}
                        </Badge>
                        <Badge variant={s.status === 'ACTIVE' ? 'accent' : 'muted'}>
                          {s.status}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {canSubmit && s.status === 'DRAFT' && s.approvalStatus === 'DRAFT' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              transitionMutation.mutate({ publicId: s.publicId, action: 'submit' })
                            }
                          >
                            Submit
                          </Button>
                        )}
                        {canApprove && s.approvalStatus !== 'APPROVED' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              transitionMutation.mutate({ publicId: s.publicId, action: 'approve' })
                            }
                          >
                            Approve
                          </Button>
                        )}
                        {canActivate &&
                          s.approvalStatus === 'APPROVED' &&
                          s.status !== 'ACTIVE' && (
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() =>
                                transitionMutation.mutate({
                                  publicId: s.publicId,
                                  action: 'activate',
                                })
                              }
                            >
                              Activate
                            </Button>
                          )}
                        {canRetire && s.status === 'ACTIVE' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              transitionMutation.mutate({ publicId: s.publicId, action: 'retire' })
                            }
                          >
                            Retire
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Examination Scheme">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="Education Board"
            value={form.boardPublicId}
            onChange={(e) => setForm({ ...form, boardPublicId: e.target.value })}
            required
          >
            <option value="">Select board...</option>
            {(boardsQuery.data?.items || []).map((b) => (
              <option key={b.publicId} value={b.publicId}>
                {b.boardName} ({b.boardCode})
              </option>
            ))}
          </Select>
          <Input
            label="Scheme Code"
            placeholder="e.g., DHSE-HSE-2025"
            helperText="Reusing an existing code automatically increments the version number."
            value={form.schemeCode}
            onChange={(e) => setForm({ ...form, schemeCode: e.target.value.toUpperCase() })}
            required
          />
          <Input
            label="Scheme Name"
            placeholder="e.g., Kerala DHSE Plus Two (2024–2027)"
            value={form.schemeName}
            onChange={(e) => setForm({ ...form, schemeName: e.target.value })}
            required
          />
          <Input
            label="Examination Type"
            value={form.examinationType}
            onChange={(e) => setForm({ ...form, examinationType: e.target.value })}
            required
          />
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Exam Year From"
              type="number"
              value={form.examYearFrom}
              onChange={(e) => setForm({ ...form, examYearFrom: Number(e.target.value) })}
              required
            />
            <Input
              label="Exam Year To"
              type="number"
              value={form.examYearTo}
              onChange={(e) => setForm({ ...form, examYearTo: Number(e.target.value) })}
            />
            <Input
              label="Effective From"
              type="date"
              value={form.effectiveFrom}
              onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Scheme
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
