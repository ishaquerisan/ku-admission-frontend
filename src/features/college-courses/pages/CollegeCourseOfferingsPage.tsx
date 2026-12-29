import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Pencil,
  Plus,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  collegeCoursesApi,
  type CollegeCourseOfferingItem,
} from '../api/college-courses.api';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import { coursesApi } from '@/features/courses/api/courses.api';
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

export function CollegeCourseOfferingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.COLLEGE_COURSE_OFFERINGS_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.COLLEGE_COURSE_OFFERINGS_UPDATE);

  const [page, setPage] = React.useState(1);
  const [yearFilter, setYearFilter] = React.useState('');
  const [collegeFilter, setCollegeFilter] = React.useState('');
  const [courseFilter, setCourseFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [approvalFilter, setApprovalFilter] = React.useState('');
  const [wizardOpen, setWizardOpen] = React.useState(false);

  // Selection for bulk approve
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [actingPublicId, setActingPublicId] = React.useState<string | null>(null);
  const [bulkApproving, setBulkApproving] = React.useState(false);

  // Edit / Review modal state
  const [editingOffering, setEditingOffering] =
    React.useState<CollegeCourseOfferingItem | null>(null);
  const [editForm, setEditForm] = React.useState({
    capParticipation: true,
    isSelfFinancing: false,
    sanctionedSeats: '',
    offeringStatus: 'ACTIVE' as CollegeCourseOfferingItem['offeringStatus'],
    approvalStatus: 'APPROVED' as CollegeCourseOfferingItem['approvalStatus'],
    remarks: '',
  });

  const [form, setForm] = React.useState({
    academicYearPublicId: '',
    collegePublicId: '',
    coursePublicId: '',
    capParticipation: true,
    isSelfFinancing: false,
    sanctionedSeats: '',
    offeringStatus: 'ACTIVE',
  });

  const yearsQuery = useQuery({
    queryKey: ['academic-years', 'all'],
    queryFn: () => academicYearsApi.list({ page: 1, limit: 50 }),
  });
  const collegesQuery = useQuery({
    queryKey: ['colleges', 'all'],
    queryFn: () => collegesApi.list({ page: 1, limit: 200 }),
  });
  const coursesQuery = useQuery({
    queryKey: ['courses', 'all'],
    queryFn: () => coursesApi.list({ page: 1, limit: 200 }),
  });

  const offeringsQuery = useQuery({
    queryKey: [
      'offerings',
      { page, yearFilter, collegeFilter, courseFilter, statusFilter, approvalFilter },
    ],
    queryFn: () =>
      collegeCoursesApi.listOfferings({
        page,
        limit: 15,
        academicYearPublicId: yearFilter || undefined,
        collegePublicId: collegeFilter || undefined,
        coursePublicId: courseFilter || undefined,
        offeringStatus: statusFilter || undefined,
        approvalStatus: approvalFilter || undefined,
      }),
  });

  React.useEffect(() => {
    setSelectedIds([]);
  }, [page, yearFilter, collegeFilter, courseFilter, statusFilter, approvalFilter]);

  const createMutation = useMutation({
    mutationFn: () =>
      collegeCoursesApi.createOffering({
        academicYearPublicId: form.academicYearPublicId,
        collegePublicId: form.collegePublicId,
        coursePublicId: form.coursePublicId,
        capParticipation: form.capParticipation,
        isSelfFinancing: form.isSelfFinancing,
        sanctionedSeats: form.sanctionedSeats ? Number(form.sanctionedSeats) : undefined,
        offeringStatus: form.offeringStatus,
      }),
    onSuccess: () => {
      toast.success('College-course offering created and approved.');
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
      setWizardOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingOffering) return;
      return collegeCoursesApi.updateOffering(editingOffering.publicId, {
        capParticipation: editForm.capParticipation,
        isSelfFinancing: editForm.isSelfFinancing,
        sanctionedSeats: editForm.sanctionedSeats ? Number(editForm.sanctionedSeats) : undefined,
        offeringStatus: editForm.offeringStatus,
        approvalStatus: editForm.approvalStatus,
        remarks: editForm.remarks,
      });
    },
    onSuccess: () => {
      toast.success('College-course offering updated.');
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
      setEditingOffering(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const quickActionMutation = useMutation({
    mutationFn: async ({
      publicId,
      payload,
    }: {
      publicId: string;
      payload: Record<string, unknown>;
    }) => {
      setActingPublicId(publicId);
      return collegeCoursesApi.updateOffering(publicId, payload);
    },
    onSuccess: (updated) => {
      toast.success(
        updated.approvalStatus === 'APPROVED'
          ? 'Offering approved and activated.'
          : updated.approvalStatus === 'REJECTED'
            ? 'Offering rejected.'
            : 'Offering updated.',
      );
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
    onSettled: () => setActingPublicId(null),
  });

  const openEditModal = (offering: CollegeCourseOfferingItem) => {
    setEditingOffering(offering);
    setEditForm({
      capParticipation: offering.capParticipation,
      isSelfFinancing: Boolean(offering.isSelfFinancing),
      sanctionedSeats: offering.sanctionedSeats ? String(offering.sanctionedSeats) : '',
      offeringStatus: offering.offeringStatus,
      approvalStatus: offering.approvalStatus,
      remarks: offering.remarks || '',
    });
  };

  const handleApproveClick = (offering: CollegeCourseOfferingItem) => {
    quickActionMutation.mutate({
      publicId: offering.publicId,
      payload: {
        offeringStatus: 'ACTIVE',
        approvalStatus: 'APPROVED',
      },
    });
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    setBulkApproving(true);
    let succeeded = 0;
    let failed = 0;
    let firstError = '';

    for (const id of selectedIds) {
      try {
        await collegeCoursesApi.updateOffering(id, {
          offeringStatus: 'ACTIVE',
          approvalStatus: 'APPROVED',
        });
        succeeded += 1;
      } catch (err) {
        failed += 1;
        if (!firstError) firstError = extractErrorMessage(err);
      }
    }

    setBulkApproving(false);
    setSelectedIds([]);
    queryClient.invalidateQueries({ queryKey: ['offerings'] });

    if (succeeded > 0 && failed === 0) {
      toast.success(`Approved and activated ${succeeded} offering(s).`);
    } else if (succeeded > 0 && failed > 0) {
      toast.warning(
        `Approved ${succeeded} offering(s); ${failed} failed (${firstError}).`,
      );
    } else if (failed > 0) {
      toast.error(`Could not approve selected offering(s): ${firstError}`);
    }
  };

  const items = offeringsQuery.data?.items || [];
  const allOnPageSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.publicId));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.publicId));
    }
  };

  const toggleSelectOne = (publicId: string) => {
    setSelectedIds((prev) =>
      prev.includes(publicId)
        ? prev.filter((id) => id !== publicId)
        : [...prev, publicId],
    );
  };

  return (
    <div>
      <PageHeader
        title="College-Course Offerings"
        description="Map programmes to colleges per academic year and manage offering approvals."
        actions={
          canCreate && (
            <Button onClick={() => setWizardOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Offering
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={collegeFilter}
              onChange={(e) => {
                setCollegeFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 max-w-[260px] rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Colleges</option>
              {(collegesQuery.data?.items || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.collegeCode} — {c.name}
                </option>
              ))}
            </select>

            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 max-w-[260px] rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Courses</option>
              {(coursesQuery.data?.items || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.programmeCode} — {c.programmeName}
                </option>
              ))}
            </select>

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
                  {y.name} ({y.status})
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Offering Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="DRAFT">Draft</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DISCONTINUED">Discontinued</option>
            </select>

            <select
              value={approvalFilter}
              onChange={(e) => {
                setApprovalFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Approvals</option>
              <option value="APPROVED">Approval: Approved</option>
              <option value="PENDING">Approval: Pending</option>
              <option value="REJECTED">Approval: Rejected</option>
            </select>

            {(collegeFilter || courseFilter || yearFilter || statusFilter || approvalFilter) && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCollegeFilter('');
                  setCourseFilter('');
                  setYearFilter('');
                  setStatusFilter('');
                  setApprovalFilter('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>

          {canUpdate && selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-foreground-muted">
                {selectedIds.length} selected
              </span>
              <Button
                size="sm"
                loading={bulkApproving}
                onClick={handleBulkApprove}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve Selected ({selectedIds.length})
              </Button>
            </div>
          )}
        </div>

        {offeringsQuery.isLoading ? (
          <TableSkeleton rows={5} columns={canUpdate ? 6 : 5} />
        ) : !offeringsQuery.data || items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No college-course offerings found"
              description="Map a college and programme for an academic year to enable sanctioned intake configuration."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    {canUpdate && (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all offerings on this page"
                        />
                      </th>
                    )}
                    <th className="px-4 py-3">College</th>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Course Type</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Academic Year</th>
                    <th className="px-4 py-3">Status &amp; Approval</th>
                    {canUpdate && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((o) => {
                    const isApprovedActive =
                      o.offeringStatus === 'ACTIVE' && o.approvalStatus === 'APPROVED';

                    return (
                      <tr key={o.publicId} className="hover:bg-slate-50/70">
                        {canUpdate && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(o.publicId)}
                              onChange={() => toggleSelectOne(o.publicId)}
                              aria-label={`Select ${o.college?.name} ${o.course?.programmeName}`}
                            />
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{o.college?.name}</p>
                          <p className="font-mono text-xs text-foreground-muted">
                            {o.college?.collegeCode}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {o.course?.programmeName}
                          </p>
                          <p className="font-mono text-xs text-foreground-muted">
                            {o.course?.programmeCode}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={o.isSelfFinancing ? 'accent' : 'primary'}>
                            {o.isSelfFinancing ? 'Self-Financing' : 'Govt / Aided'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold">
                          {o.sanctionedSeats ? (
                            `${o.sanctionedSeats} seats`
                          ) : (
                            <span className="text-foreground-muted">Not set</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">{o.academicYear?.name}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge
                              variant={
                                o.offeringStatus === 'ACTIVE'
                                  ? 'success'
                                  : o.offeringStatus === 'INACTIVE' ||
                                      o.offeringStatus === 'DISCONTINUED'
                                    ? 'muted'
                                    : 'warning'
                              }
                            >
                              {o.offeringStatus}
                            </Badge>
                            <Badge
                              variant={
                                o.approvalStatus === 'APPROVED'
                                  ? 'success'
                                  : o.approvalStatus === 'REJECTED'
                                    ? 'danger'
                                    : 'warning'
                              }
                            >
                              {o.approvalStatus}
                            </Badge>
                            {o.capParticipation && <Badge variant="accent">CAP</Badge>}
                          </div>
                        </td>
                        {canUpdate && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {!isApprovedActive && (
                                <Button
                                  type="button"
                                  size="sm"
                                  loading={actingPublicId === o.publicId}
                                  onClick={() => handleApproveClick(o)}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </Button>
                              )}
                              {o.approvalStatus !== 'REJECTED' && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  loading={actingPublicId === o.publicId}
                                  onClick={() =>
                                    quickActionMutation.mutate({
                                      publicId: o.publicId,
                                      payload: {
                                        approvalStatus: 'REJECTED',
                                        offeringStatus: 'INACTIVE',
                                      },
                                    })
                                  }
                                >
                                  <XCircle className="h-3.5 w-3.5 text-status-danger" />
                                  Reject
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openEditModal(o)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={offeringsQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      {/* Create Offering Modal */}
      <Modal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Configure College-Course Offering"
        description="Duplicate college-course-year mappings are rejected automatically."
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="1. Academic Year"
            value={form.academicYearPublicId}
            onChange={(e) => setForm({ ...form, academicYearPublicId: e.target.value })}
            required
          >
            <option value="">Select academic year...</option>
            {(yearsQuery.data?.items || []).map((y) => (
              <option key={y.publicId} value={y.publicId}>
                {y.name} ({y.code})
              </option>
            ))}
          </Select>

          <Select
            label="2. College"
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

          <Select
            label="3. Programme / Course"
            value={form.coursePublicId}
            onChange={(e) => setForm({ ...form, coursePublicId: e.target.value })}
            required
          >
            <option value="">Select programme...</option>
            {(coursesQuery.data?.items || []).map((c) => (
              <option key={c.publicId} value={c.publicId}>
                {c.programmeName} ({c.programmeCode})
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="4. Course Type"
              value={form.isSelfFinancing ? 'SF' : 'REGULAR'}
              onChange={(e) =>
                setForm({ ...form, isSelfFinancing: e.target.value === 'SF' })
              }
            >
              <option value="REGULAR">Government / Aided (Regular)</option>
              <option value="SF">Self-Financing</option>
            </Select>

            <Input
              label="5. Course Seats (Total Approved)"
              type="number"
              min={1}
              placeholder="e.g., 50"
              value={form.sanctionedSeats}
              onChange={(e) => setForm({ ...form, sanctionedSeats: e.target.value })}
              required
            />
          </div>

          <Select
            label="6. Initial Offering Status"
            value={form.offeringStatus}
            onChange={(e) => setForm({ ...form, offeringStatus: e.target.value })}
          >
            <option value="ACTIVE">Active (Approved)</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="DRAFT">Draft</option>
          </Select>

          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.capParticipation}
                onChange={(e) => setForm({ ...form, capParticipation: e.target.checked })}
              />
              CAP Participation
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setWizardOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Save Offering
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Offering Modal */}
      <Modal
        open={Boolean(editingOffering)}
        onClose={() => setEditingOffering(null)}
        title="Edit College-Course Offering"
        description={
          editingOffering
            ? `${editingOffering.college?.name} — ${editingOffering.course?.programmeName} (${editingOffering.academicYear?.name})`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Course Type"
              value={editForm.isSelfFinancing ? 'SF' : 'REGULAR'}
              onChange={(e) =>
                setEditForm({ ...editForm, isSelfFinancing: e.target.value === 'SF' })
              }
            >
              <option value="REGULAR">Government / Aided (Regular)</option>
              <option value="SF">Self-Financing</option>
            </Select>

            <Input
              label="Course Seats (Total Approved)"
              type="number"
              min={1}
              placeholder="e.g., 50"
              value={editForm.sanctionedSeats}
              onChange={(e) =>
                setEditForm({ ...editForm, sanctionedSeats: e.target.value })
              }
            />

            <Select
              label="Offering Status"
              value={editForm.offeringStatus}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  offeringStatus: e.target
                    .value as CollegeCourseOfferingItem['offeringStatus'],
                })
              }
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="PENDING_APPROVAL">PENDING APPROVAL</option>
              <option value="DRAFT">DRAFT</option>
              <option value="DISCONTINUED">DISCONTINUED</option>
            </Select>

            <Select
              label="Approval Status"
              value={editForm.approvalStatus}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  approvalStatus: e.target
                    .value as CollegeCourseOfferingItem['approvalStatus'],
                })
              }
            >
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="PENDING">PENDING</option>
            </Select>
          </div>

          <Input
            label="Remarks (optional)"
            placeholder="Approval or rejection note..."
            value={editForm.remarks}
            onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
          />

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.capParticipation}
                onChange={(e) =>
                  setEditForm({ ...editForm, capParticipation: e.target.checked })
                }
              />
              CAP Participation
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingOffering(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
