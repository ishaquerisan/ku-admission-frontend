import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { affiliationsApi } from '@/features/college-courses/api/college-courses.api';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';

export function AffiliationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.AFFILIATIONS_CREATE);
  const canVerify = hasPermission(user, PERMISSIONS.AFFILIATIONS_VERIFY);

  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    collegePublicId: '',
    authority: 'Kannur University Syndicate',
    referenceNumber: '',
    approvalDate: '',
    validFrom: '',
    validTo: '',
    remarks: '',
  });

  const collegesQuery = useQuery({
    queryKey: ['colleges', 'all'],
    queryFn: () => collegesApi.list({ page: 1, limit: 100 }),
  });

  const affiliationsQuery = useQuery({
    queryKey: ['affiliations', { page }],
    queryFn: () => affiliationsApi.list({ page, limit: 15 }),
  });

  const createMutation = useMutation({
    mutationFn: () => affiliationsApi.create(form),
    onSuccess: () => {
      toast.success('Affiliation recorded.');
      queryClient.invalidateQueries({ queryKey: ['affiliations'] });
      setCreateOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ publicId, status }: { publicId: string; status: 'VERIFIED' | 'REJECTED' }) =>
      affiliationsApi.verify(publicId, { verificationStatus: status }),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.status === 'REJECTED'
          ? 'Affiliation cancelled. Any linked active offerings have been moved back to Pending Approval.'
          : 'Affiliation verified successfully.',
      );
      queryClient.invalidateQueries({ queryKey: ['affiliations'] });
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Affiliations & Approvals"
        description="Record and verify college/programme affiliation orders and validity periods."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Record Affiliation
            </Button>
          )
        }
      />

      <Card>
        {affiliationsQuery.isLoading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : !affiliationsQuery.data || affiliationsQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No affiliations recorded"
              description="Record affiliation approval orders before activating college-course offerings."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">College</th>
                    <th className="px-4 py-3">Reference &amp; Authority</th>
                    <th className="px-4 py-3">Validity Period</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {affiliationsQuery.data.items.map((a) => (
                    <tr key={a.publicId}>
                      <td className="px-4 py-3 font-medium">{a.college?.name}</td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-medium">{a.referenceNumber}</p>
                        <p className="text-xs text-foreground-muted">{a.authority}</p>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        {a.validFrom} to {a.validTo}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            a.verificationStatus === 'VERIFIED'
                              ? 'success'
                              : a.verificationStatus === 'REJECTED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {a.verificationStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canVerify && a.verificationStatus === 'PENDING' && (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() =>
                                verifyMutation.mutate({ publicId: a.publicId, status: 'VERIFIED' })
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Verify
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-status-danger"
                              onClick={() =>
                                verifyMutation.mutate({ publicId: a.publicId, status: 'REJECTED' })
                              }
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        )}
                        {canVerify && a.verificationStatus === 'VERIFIED' && (
                          <div className="flex justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-status-danger"
                              onClick={() =>
                                verifyMutation.mutate({ publicId: a.publicId, status: 'REJECTED' })
                              }
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel Affiliation
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={affiliationsQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Record Affiliation">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="College"
            value={form.collegePublicId}
            onChange={(e) => setForm({ ...form, collegePublicId: e.target.value })}
            required
          >
            <option value="">Select college...</option>
            {(collegesQuery.data?.items || []).map((c) => (
              <option key={c.publicId} value={c.publicId}>
                {c.name} ({c.collegeCode})
              </option>
            ))}
          </Select>
          <Input
            label="Approval Authority"
            value={form.authority}
            onChange={(e) => setForm({ ...form, authority: e.target.value })}
            required
          />
          <Input
            label="Reference / Order Number"
            value={form.referenceNumber}
            onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Approval Date"
              type="date"
              value={form.approvalDate}
              onChange={(e) => setForm({ ...form, approvalDate: e.target.value })}
              required
            />
            <Input
              label="Valid From"
              type="date"
              value={form.validFrom}
              onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
              required
            />
            <Input
              label="Valid To"
              type="date"
              value={form.validTo}
              onChange={(e) => setForm({ ...form, validTo: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Save Affiliation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
