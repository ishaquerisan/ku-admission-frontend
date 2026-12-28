import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarRange, Info, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  academicYearsApi,
  type AcademicYearItem,
} from '../api/academic-years.api';
import {
  academicYearSchema,
  type AcademicYearFormValues,
} from '../schemas/academic-year.schema';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { formatDateIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { AcademicYearStatusBadge } from '../components/AcademicYearStatusBadge';

type TransitionAction = {
  type: 'activate' | 'close' | 'archive';
  year: AcademicYearItem;
};

export function AcademicYearsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canCreate = hasPermission(user, PERMISSIONS.ACADEMIC_YEARS_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.ACADEMIC_YEARS_UPDATE);
  const canActivate = hasPermission(user, PERMISSIONS.ACADEMIC_YEARS_ACTIVATE);

  const [page, setPage] = React.useState(1);
  const [statusFilter, setStatusFilter] = React.useState('');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingYear, setEditingYear] = React.useState<AcademicYearItem | null>(
    null,
  );
  const [transition, setTransition] = React.useState<TransitionAction | null>(
    null,
  );

  const yearsQuery = useQuery({
    queryKey: ['academic-years', { page, status: statusFilter }],
    queryFn: () =>
      academicYearsApi.list({
        page,
        limit: 15,
        status: statusFilter || undefined,
      }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AcademicYearFormValues>({
    resolver: zodResolver(academicYearSchema),
  });

  const openCreate = () => {
    setEditingYear(null);
    reset({ name: '', code: '', startDate: '', endDate: '' });
    setModalOpen(true);
  };

  const openEdit = (year: AcademicYearItem) => {
    setEditingYear(year);
    reset({
      name: year.name,
      code: year.code,
      startDate: year.startDate.slice(0, 10),
      endDate: year.endDate.slice(0, 10),
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (values: AcademicYearFormValues) => {
      if (editingYear) {
        return academicYearsApi.update(editingYear.publicId, {
          name: values.name,
          startDate: values.startDate,
          endDate: values.endDate,
        });
      }
      return academicYearsApi.create(values);
    },
    onSuccess: () => {
      toast.success(
        editingYear ? 'Academic year updated.' : 'Academic year created.',
      );
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setModalOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const transitionMutation = useMutation({
    mutationFn: async (action: TransitionAction) => {
      if (action.type === 'activate') {
        return academicYearsApi.activate(action.year.publicId);
      }
      if (action.type === 'close') {
        return academicYearsApi.close(action.year.publicId);
      }
      return academicYearsApi.archive(action.year.publicId);
    },
    onSuccess: (updated) => {
      toast.success(`Academic year ${updated.name} is now ${updated.status}.`);
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setTransition(null);
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
      setTransition(null);
    },
  });

  return (
    <div>
      <PageHeader
        title="Academic Years"
        description="Configure institutional academic years and control the single active admission cycle."
        actions={
          canCreate && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Academic Year
            </Button>
          )
        }
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondaryAccent" />
        <p>
          <strong>Academic Year vs. Admission Schedule:</strong> The start and
          end dates below represent the university academic calendar period.
          Registration windows, allotment schedules, and year-specific admission
          rules are configured separately in later modules.
        </p>
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-border p-4">
          <select
            aria-label="Filter academic years by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="CLOSED">Closed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        {yearsQuery.isLoading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : yearsQuery.isError ? (
          <div className="p-4">
            <ErrorState
              message="Unable to load academic years."
              onRetry={() => yearsQuery.refetch()}
            />
          </div>
        ) : !yearsQuery.data || yearsQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<CalendarRange className="h-5 w-5" />}
              title="No academic years configured"
              description="Create your first academic year (for example, 2026–27) and activate it to establish the current cycle."
              action={
                canCreate && (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    Create Academic Year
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
                    <th className="px-4 py-3">Academic Year</th>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Academic Period</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {yearsQuery.data.items.map((year) => (
                    <tr key={year.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {year.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground-muted">
                        {year.code}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-foreground">
                        {formatDateIST(year.startDate)} –{' '}
                        {formatDateIST(year.endDate)}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicYearStatusBadge
                          status={year.status}
                          isCurrent={year.isCurrent}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {canUpdate && year.status !== 'ARCHIVED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEdit(year)}
                            >
                              Edit
                            </Button>
                          )}
                          {canActivate &&
                            year.status !== 'ACTIVE' &&
                            year.status !== 'ARCHIVED' && (
                              <Button
                                variant="accent"
                                size="sm"
                                onClick={() =>
                                  setTransition({ type: 'activate', year })
                                }
                              >
                                Set Active
                              </Button>
                            )}
                          {canUpdate && year.status === 'ACTIVE' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setTransition({ type: 'close', year })
                              }
                            >
                              Close
                            </Button>
                          )}
                          {canUpdate &&
                            (year.status === 'CLOSED' ||
                              year.status === 'DRAFT') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setTransition({ type: 'archive', year })
                                }
                              >
                                Archive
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
              meta={yearsQuery.data.meta}
              onPageChange={(next) => setPage(next)}
            />
          </>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingYear ? 'Edit Academic Year' : 'Create Academic Year'}
        description="Define the academic year label and calendar date range."
      >
        <form
          onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <Input
            label="Display Name"
            placeholder="e.g., 2026–27"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Unique Code"
            placeholder="e.g., 2026-27"
            disabled={Boolean(editingYear)}
            helperText={
              editingYear
                ? 'Academic year code cannot be changed after creation.'
                : 'Alphanumeric with hyphens/underscores.'
            }
            error={errors.code?.message}
            {...register('code')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Academic Start Date"
              type="date"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              label="Academic End Date"
              type="date"
              error={errors.endDate?.message}
              {...register('endDate')}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editingYear ? 'Save Changes' : 'Create Year'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(transition)}
        title={
          transition?.type === 'activate'
            ? `Activate ${transition.year.name} as Current Year?`
            : transition?.type === 'close'
              ? `Close Academic Year ${transition.year.name}?`
              : `Archive Academic Year ${transition?.year.name}?`
        }
        description={
          transition?.type === 'activate'
            ? 'Only one academic year can be active at a time. Any currently active academic year will automatically be transitioned to CLOSED without deleting historical records.'
            : transition?.type === 'close'
              ? 'Closing this academic year removes it as the current active cycle while preserving all historical data.'
              : 'Archiving makes this academic year read-only for long-term record retention. Historical data will remain intact.'
        }
        confirmLabel={
          transition?.type === 'activate'
            ? 'Activate Year'
            : transition?.type === 'close'
              ? 'Close Year'
              : 'Archive Year'
        }
        variant={transition?.type === 'activate' ? 'accent' : 'primary'}
        loading={transitionMutation.isPending}
        onConfirm={() => {
          if (transition) transitionMutation.mutate(transition);
        }}
        onCancel={() => setTransition(null)}
      />
    </div>
  );
}
