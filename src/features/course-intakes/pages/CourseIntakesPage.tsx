import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  collegeCoursesApi,
  courseIntakesApi,
  type CourseIntakeItem,
} from '@/features/college-courses/api/college-courses.api';
import { academicYearsApi } from '@/features/academic-years/api/academic-years.api';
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

export function CourseIntakesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canCreate = hasPermission(user, PERMISSIONS.COURSE_INTAKES_CREATE);
  const canSubmit = hasPermission(user, PERMISSIONS.COURSE_INTAKES_SUBMIT);
  const canVerify = hasPermission(user, PERMISSIONS.COURSE_INTAKES_VERIFY);
  const canApprove = hasPermission(user, PERMISSIONS.COURSE_INTAKES_APPROVE);
  const canAmend = hasPermission(user, PERMISSIONS.COURSE_INTAKES_AMEND);

  const [page, setPage] = React.useState(1);
  const [yearFilter, setYearFilter] = React.useState('');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [amendTarget, setAmendTarget] = React.useState<CourseIntakeItem | null>(null);

  const [form, setForm] = React.useState({
    offeringPublicId: '',
    sanctionedIntake: 40,
    approvedAdditionalIntake: 0,
    approvalReference: '',
    remarks: '',
  });

  const [amendForm, setAmendForm] = React.useState({
    sanctionedIntake: 40,
    approvedAdditionalIntake: 0,
    approvalReference: '',
    remarks: '',
  });

  const yearsQuery = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });

  const offeringsQuery = useQuery({
    queryKey: ['offerings', 'all'],
    queryFn: () => collegeCoursesApi.listOfferings({ page: 1, limit: 100 }),
  });

  const intakesQuery = useQuery({
    queryKey: ['intakes', { page, yearFilter }],
    queryFn: () =>
      courseIntakesApi.list({
        page,
        limit: 15,
        academicYearPublicId: yearFilter || undefined,
      }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['intakes'] });

  const createMutation = useMutation({
    mutationFn: () => courseIntakesApi.create(form),
    onSuccess: () => {
      toast.success('Intake draft created.');
      invalidate();
      setCreateOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      type,
      publicId,
    }: {
      type: 'submit' | 'verify' | 'approve' | 'reject';
      publicId: string;
    }) => {
      if (type === 'submit') return courseIntakesApi.submit(publicId);
      if (type === 'verify') return courseIntakesApi.verify(publicId, {});
      if (type === 'approve') return courseIntakesApi.approve(publicId, {});
      return courseIntakesApi.reject(publicId, {});
    },
    onSuccess: (updated) => {
      toast.success(`Intake status updated to ${updated.status}.`);
      invalidate();
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const amendMutation = useMutation({
    mutationFn: () =>
      courseIntakesApi.amend(amendTarget!.publicId, amendForm),
    onSuccess: (updated) => {
      toast.success(`Amended to version v${updated.versionNumber}.`);
      invalidate();
      setAmendTarget(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Sanctioned Intake"
        description="Academic-year-wise sanctioned and approved additional intake with versioned amendments."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Intake Record
            </Button>
          )
        }
      />

      <Card>
        <div className="border-b border-border p-4">
          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option value="">All Academic Years</option>
            {(yearsQuery.data?.items || []).map((y) => (
              <option key={y.publicId} value={y.publicId}>
                {y.name}
              </option>
            ))}
          </select>
        </div>

        {intakesQuery.isLoading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : !intakesQuery.data || intakesQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No intake records configured"
              description="Create annual intake entries for active college-course offerings."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">College &amp; Programme</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Sanctioned</th>
                    <th className="px-4 py-3">Additional</th>
                    <th className="px-4 py-3">Effective Total</th>
                    <th className="px-4 py-3">Status &amp; Ver.</th>
                    <th className="px-4 py-3 text-right">Workflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {intakesQuery.data.items.map((item) => (
                    <tr key={item.publicId}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{item.offering?.college?.name}</p>
                        <p className="text-xs text-foreground-muted">{item.offering?.course?.programmeName}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{item.offering?.academicYear?.name}</td>
                      <td className="px-4 py-3 tabular-nums font-medium">{item.sanctionedIntake}</td>
                      <td className="px-4 py-3 tabular-nums text-foreground-muted">
                        +{item.approvedAdditionalIntake}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-primary">
                        {item.effectiveTotalIntake}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              item.status === 'APPROVED'
                                ? 'success'
                                : item.status === 'SUPERSEDED'
                                  ? 'muted'
                                  : item.status === 'REJECTED'
                                    ? 'danger'
                                    : 'warning'
                            }
                          >
                            {item.status}
                          </Badge>
                          <span className="font-mono text-xs text-foreground-muted">
                            v{item.versionNumber}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {canSubmit && item.status === 'DRAFT' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                actionMutation.mutate({ type: 'submit', publicId: item.publicId })
                              }
                            >
                              Submit
                            </Button>
                          )}
                          {canVerify && item.status === 'SUBMITTED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                actionMutation.mutate({ type: 'verify', publicId: item.publicId })
                              }
                            >
                              Verify
                            </Button>
                          )}
                          {canApprove &&
                            (item.status === 'VERIFIED' || item.status === 'SUBMITTED') && (
                              <Button
                                variant="accent"
                                size="sm"
                                onClick={() =>
                                  actionMutation.mutate({ type: 'approve', publicId: item.publicId })
                                }
                              >
                                Approve
                              </Button>
                            )}
                          {canAmend && item.status === 'APPROVED' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setAmendTarget(item);
                                setAmendForm({
                                  sanctionedIntake: item.sanctionedIntake,
                                  approvedAdditionalIntake: item.approvedAdditionalIntake,
                                  approvalReference: '',
                                  remarks: '',
                                });
                              }}
                            >
                              Amend
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={intakesQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Sanctioned Intake">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="College-Course Offering"
            value={form.offeringPublicId}
            onChange={(e) => setForm({ ...form, offeringPublicId: e.target.value })}
            required
          >
            <option value="">Select offering...</option>
            {(offeringsQuery.data?.items || []).map((o) => (
              <option key={o.publicId} value={o.publicId}>
                {o.academicYear?.code} · {o.college?.collegeCode} · {o.course?.programmeName}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Sanctioned Intake"
              type="number"
              min={0}
              value={form.sanctionedIntake}
              onChange={(e) => setForm({ ...form, sanctionedIntake: Number(e.target.value) })}
              required
            />
            <Input
              label="Approved Additional Intake"
              type="number"
              min={0}
              value={form.approvedAdditionalIntake}
              onChange={(e) =>
                setForm({ ...form, approvedAdditionalIntake: Number(e.target.value) })
              }
            />
          </div>
          <Input
            label="Approval Reference"
            value={form.approvalReference}
            onChange={(e) => setForm({ ...form, approvalReference: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Save Draft
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(amendTarget)}
        onClose={() => setAmendTarget(null)}
        title={`Amend Intake (Creates v${(amendTarget?.versionNumber || 1) + 1})`}
        description="Previous approved version will be preserved as SUPERSEDED for audit history."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            amendMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="New Sanctioned Intake"
              type="number"
              min={0}
              value={amendForm.sanctionedIntake}
              onChange={(e) =>
                setAmendForm({ ...amendForm, sanctionedIntake: Number(e.target.value) })
              }
              required
            />
            <Input
              label="New Additional Intake"
              type="number"
              min={0}
              value={amendForm.approvedAdditionalIntake}
              onChange={(e) =>
                setAmendForm({
                  ...amendForm,
                  approvedAdditionalIntake: Number(e.target.value),
                })
              }
            />
          </div>
          <Input
            label="University Order / Approval Reference"
            value={amendForm.approvalReference}
            onChange={(e) =>
              setAmendForm({ ...amendForm, approvalReference: e.target.value })
            }
            required
          />
          <Input
            label="Reason for Amendment"
            value={amendForm.remarks}
            onChange={(e) => setAmendForm({ ...amendForm, remarks: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAmendTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={amendMutation.isPending}>
              Create Amended Version
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
