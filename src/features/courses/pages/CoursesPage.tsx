import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Pencil, Plus, PowerOff, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  coursesApi,
  type CourseItem,
  type CourseStatus,
  type ProgrammeLevel,
} from '../api/courses.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAdmissionContext } from '@/app/providers/AdmissionContextProvider';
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

interface CourseFormState {
  programmeCode: string;
  programmeName: string;
  shortName: string;
  programmeLevel: ProgrammeLevel;
  programmeCategoryPublicId: string;
  facultyGroup: string;
  durationYears: number;
  durationSemesters: number;
  awardTitle: string;
  admissionRouteType: string;
  officialReference: string;
  description: string;
  defaultCapParticipation: boolean;
  eligibilityProfileRequired: boolean;
  subjectSpecificIndexRequired: boolean;
  isLanguageProgramme: boolean;
  isProfessionalProgramme: boolean;
  status: CourseStatus;
}

const EMPTY_COURSE_FORM: CourseFormState = {
  programmeCode: '',
  programmeName: '',
  shortName: '',
  programmeLevel: 'UG',
  programmeCategoryPublicId: '',
  facultyGroup: '',
  durationYears: 4,
  durationSemesters: 8,
  awardTitle: '',
  admissionRouteType: 'CAP',
  officialReference: '',
  description: '',
  defaultCapParticipation: true,
  eligibilityProfileRequired: true,
  subjectSpecificIndexRequired: false,
  isLanguageProgramme: false,
  isProfessionalProgramme: false,
  status: 'ACTIVE',
};

export function CoursesPage() {
  const { user } = useAuth();
  const { activeAdmissionType } = useAdmissionContext();
  const activeStreamCode = (activeAdmissionType?.code ?? 'UG').toUpperCase();
  const defaultLevelForStream: ProgrammeLevel =
    activeStreamCode === 'PG' || activeStreamCode === 'PG_DEPT'
      ? 'PG'
      : activeStreamCode === 'DIPLOMA'
        ? 'DIPLOMA'
        : activeStreamCode === 'INTEGRATED'
          ? 'INTEGRATED'
          : 'UG';
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.COURSES_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.COURSES_UPDATE);
  const canChangeStatus = hasPermission(user, PERMISSIONS.COURSES_CHANGE_STATUS);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');

  const [createOpen, setCreateOpen] = React.useState(false);
  const [form, setForm] = React.useState<CourseFormState>(EMPTY_COURSE_FORM);

  const [editingCourse, setEditingCourse] = React.useState<CourseItem | null>(null);
  const [editForm, setEditForm] = React.useState<CourseFormState>(EMPTY_COURSE_FORM);
  const [togglingPublicId, setTogglingPublicId] = React.useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['programme-categories'],
    queryFn: coursesApi.listCategories,
  });

  const coursesQuery = useQuery({
    queryKey: ['courses', activeAdmissionType?.publicId, { page, search, categoryFilter, statusFilter }],
    queryFn: () =>
      coursesApi.list({
        page,
        limit: 15,
        search: search.trim() || undefined,
        programmeCategoryPublicId: categoryFilter || undefined,
        status: statusFilter || undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      coursesApi.create({
        programmeCode: form.programmeCode,
        programmeName: form.programmeName,
        shortName: form.shortName || undefined,
        programmeLevel: form.programmeLevel,
        programmeCategoryPublicId: form.programmeCategoryPublicId,
        facultyGroup: form.facultyGroup || undefined,
        durationYears: form.durationYears,
        durationSemesters: form.durationSemesters,
        awardTitle: form.awardTitle || undefined,
        admissionRouteType: form.admissionRouteType || 'CAP',
        officialReference: form.officialReference || undefined,
        description: form.description || undefined,
        defaultCapParticipation: form.defaultCapParticipation,
        eligibilityProfileRequired: form.eligibilityProfileRequired,
        subjectSpecificIndexRequired: form.subjectSpecificIndexRequired,
        isLanguageProgramme: form.isLanguageProgramme,
        isProfessionalProgramme: form.isProfessionalProgramme,
        status: form.status,
      }),
    onSuccess: () => {
      toast.success('Programme / course created.');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCreateOpen(false);
      setForm(EMPTY_COURSE_FORM);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingCourse) return;
      await coursesApi.update(editingCourse.publicId, {
        programmeName: editForm.programmeName,
        shortName: editForm.shortName,
        programmeLevel: editForm.programmeLevel,
        programmeCategoryPublicId: editForm.programmeCategoryPublicId || undefined,
        facultyGroup: editForm.facultyGroup,
        durationYears: editForm.durationYears,
        durationSemesters: editForm.durationSemesters,
        awardTitle: editForm.awardTitle,
        admissionRouteType: editForm.admissionRouteType || 'CAP',
        officialReference: editForm.officialReference,
        description: editForm.description,
        defaultCapParticipation: editForm.defaultCapParticipation,
        eligibilityProfileRequired: editForm.eligibilityProfileRequired,
        subjectSpecificIndexRequired: editForm.subjectSpecificIndexRequired,
        isLanguageProgramme: editForm.isLanguageProgramme,
        isProfessionalProgramme: editForm.isProfessionalProgramme,
      });

      if (canChangeStatus && editForm.status !== editingCourse.status) {
        await coursesApi.updateStatus(editingCourse.publicId, editForm.status);
      }
    },
    onSuccess: () => {
      toast.success('Programme / course updated.');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setEditingCourse(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ publicId, status }: { publicId: string; status: CourseStatus }) => {
      setTogglingPublicId(publicId);
      return coursesApi.updateStatus(publicId, status);
    },
    onSuccess: (updated) => {
      toast.success(
        `${updated.programmeName} marked as ${updated.status}.`,
      );
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
    onSettled: () => setTogglingPublicId(null),
  });

  const openEditModal = (course: CourseItem) => {
    setEditingCourse(course);
    setEditForm({
      programmeCode: course.programmeCode,
      programmeName: course.programmeName,
      shortName: course.shortName || '',
      programmeLevel: course.programmeLevel,
      programmeCategoryPublicId: course.programmeCategory?.publicId || '',
      facultyGroup: course.facultyGroup || '',
      durationYears: course.durationYears,
      durationSemesters: course.durationSemesters,
      awardTitle: course.awardTitle || '',
      admissionRouteType: course.admissionRouteType || 'CAP',
      officialReference: course.officialReference || '',
      description: course.description || '',
      defaultCapParticipation: course.defaultCapParticipation,
      eligibilityProfileRequired: course.eligibilityProfileRequired,
      subjectSpecificIndexRequired: course.subjectSpecificIndexRequired,
      isLanguageProgramme: course.isLanguageProgramme,
      isProfessionalProgramme: course.isProfessionalProgramme,
      status: course.status,
    });
  };

  const showActionsCol = canUpdate || canChangeStatus;

  return (
    <div>
      <PageHeader
        title={`${activeStreamCode} Courses / Programmes`}
        description={`Manage ${activeAdmissionType?.name ?? activeStreamCode} programmes, categories, duration, and admission metadata.`}
        actions={
          canCreate && (
            <Button
              onClick={() => {
                setForm({
                  ...EMPTY_COURSE_FORM,
                  programmeLevel: defaultLevelForStream,
                  durationYears: defaultLevelForStream === 'PG' ? 2 : 4,
                  durationSemesters: defaultLevelForStream === 'PG' ? 4 : 8,
                });
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add {activeStreamCode} Programme
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search programme name or code..."
              className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data || []).map((c) => (
              <option key={c.publicId} value={c.publicId}>
                {c.name}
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
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        {coursesQuery.isLoading ? (
          <TableSkeleton rows={5} columns={showActionsCol ? 6 : 5} />
        ) : !coursesQuery.data || coursesQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No programmes configured"
              description="Add undergraduate or postgraduate programmes to enable college-course offerings."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Level &amp; Duration</th>
                    <th className="px-4 py-3">CAP Default</th>
                    <th className="px-4 py-3">Status</th>
                    {showActionsCol && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coursesQuery.data.items.map((c) => (
                    <tr key={c.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{c.programmeName}</p>
                        <p className="font-mono text-xs text-foreground-muted">{c.programmeCode}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{c.programmeCategory?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        {c.programmeLevel} · {c.durationYears} yrs ({c.durationSemesters} sem)
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={c.defaultCapParticipation ? 'accent' : 'default'}>
                          {c.defaultCapParticipation ? 'CAP' : 'Non-CAP'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            c.status === 'ACTIVE'
                              ? 'success'
                              : c.status === 'DRAFT'
                                ? 'warning'
                                : 'muted'
                          }
                        >
                          {c.status}
                        </Badge>
                      </td>
                      {showActionsCol && (
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {canUpdate && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openEditModal(c)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            )}
                            {canChangeStatus && (
                              <Button
                                type="button"
                                variant={c.status === 'ACTIVE' ? 'outline' : 'primary'}
                                size="sm"
                                loading={togglingPublicId === c.publicId}
                                onClick={() =>
                                  statusMutation.mutate({
                                    publicId: c.publicId,
                                    status: c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                  })
                                }
                              >
                                {c.status === 'ACTIVE' ? (
                                  <>
                                    <PowerOff className="h-3.5 w-3.5" />
                                    Set Inactive
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Set Active
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={coursesQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      {/* Create Course Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Programme / Course"
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Programme Code"
              placeholder="e.g., FYUGP-BSC-CS"
              value={form.programmeCode}
              onChange={(e) => setForm({ ...form, programmeCode: e.target.value.toUpperCase() })}
              required
            />
            <Input
              label="Programme Name"
              placeholder="e.g., B.Sc. Computer Science (Honours)"
              value={form.programmeName}
              onChange={(e) => setForm({ ...form, programmeName: e.target.value })}
              required
            />
            <Select
              label="Programme Category"
              value={form.programmeCategoryPublicId}
              onChange={(e) => setForm({ ...form, programmeCategoryPublicId: e.target.value })}
              required
            >
              <option value="">Select category...</option>
              {(categoriesQuery.data || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Programme Level"
              value={form.programmeLevel}
              onChange={(e) =>
                setForm({ ...form, programmeLevel: e.target.value as ProgrammeLevel })
              }
            >
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="INTEGRATED">Integrated</option>
              <option value="DIPLOMA">Diploma</option>
            </Select>
            <Input
              label="Duration (Years)"
              type="number"
              min={1}
              max={10}
              value={form.durationYears}
              onChange={(e) => setForm({ ...form, durationYears: Number(e.target.value) })}
            />
            <Input
              label="Duration (Semesters)"
              type="number"
              min={1}
              max={20}
              value={form.durationSemesters}
              onChange={(e) => setForm({ ...form, durationSemesters: Number(e.target.value) })}
            />
            <Input
              label="Short Name"
              placeholder="e.g., B.Sc CS"
              value={form.shortName}
              onChange={(e) => setForm({ ...form, shortName: e.target.value })}
            />
            <Input
              label="Faculty Group"
              placeholder="e.g., Science"
              value={form.facultyGroup}
              onChange={(e) => setForm({ ...form, facultyGroup: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.defaultCapParticipation}
                onChange={(e) => setForm({ ...form, defaultCapParticipation: e.target.checked })}
              />
              Default CAP Participation
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isLanguageProgramme}
                onChange={(e) => setForm({ ...form, isLanguageProgramme: e.target.checked })}
              />
              Language Programme
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Programme
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Course Modal */}
      <Modal
        open={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        title="Edit Programme / Course"
        description={
          editingCourse
            ? `Update metadata and availability for ${editingCourse.programmeCode}.`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Programme Code"
              value={editForm.programmeCode}
              disabled
            />
            <Input
              label="Programme Name"
              value={editForm.programmeName}
              onChange={(e) => setEditForm({ ...editForm, programmeName: e.target.value })}
              required
            />
            <Select
              label="Programme Category"
              value={editForm.programmeCategoryPublicId}
              onChange={(e) =>
                setEditForm({ ...editForm, programmeCategoryPublicId: e.target.value })
              }
              required
            >
              <option value="">Select category...</option>
              {(categoriesQuery.data || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Programme Level"
              value={editForm.programmeLevel}
              onChange={(e) =>
                setEditForm({ ...editForm, programmeLevel: e.target.value as ProgrammeLevel })
              }
            >
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="INTEGRATED">Integrated</option>
              <option value="DIPLOMA">Diploma</option>
            </Select>
            <Input
              label="Short Name"
              value={editForm.shortName}
              onChange={(e) => setEditForm({ ...editForm, shortName: e.target.value })}
            />
            <Input
              label="Faculty Group"
              value={editForm.facultyGroup}
              onChange={(e) => setEditForm({ ...editForm, facultyGroup: e.target.value })}
            />
            <Input
              label="Duration (Years)"
              type="number"
              min={1}
              max={10}
              value={editForm.durationYears}
              onChange={(e) => setEditForm({ ...editForm, durationYears: Number(e.target.value) })}
            />
            <Input
              label="Duration (Semesters)"
              type="number"
              min={1}
              max={20}
              value={editForm.durationSemesters}
              onChange={(e) =>
                setEditForm({ ...editForm, durationSemesters: Number(e.target.value) })
              }
            />
            <Input
              label="Award Title"
              value={editForm.awardTitle}
              onChange={(e) => setEditForm({ ...editForm, awardTitle: e.target.value })}
            />
            <Input
              label="Admission Route Type"
              value={editForm.admissionRouteType}
              onChange={(e) => setEditForm({ ...editForm, admissionRouteType: e.target.value })}
            />
            <Input
              label="Official Reference"
              value={editForm.officialReference}
              onChange={(e) => setEditForm({ ...editForm, officialReference: e.target.value })}
            />
            {canChangeStatus && (
              <Select
                label="Status"
                value={editForm.status}
                onChange={(e) =>
                  setEditForm({ ...editForm, status: e.target.value as CourseStatus })
                }
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </Select>
            )}
            <div className="sm:col-span-2">
              <Input
                label="Description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.defaultCapParticipation}
                onChange={(e) =>
                  setEditForm({ ...editForm, defaultCapParticipation: e.target.checked })
                }
              />
              Default CAP Participation
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.eligibilityProfileRequired}
                onChange={(e) =>
                  setEditForm({ ...editForm, eligibilityProfileRequired: e.target.checked })
                }
              />
              Eligibility Profile Required
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.subjectSpecificIndexRequired}
                onChange={(e) =>
                  setEditForm({ ...editForm, subjectSpecificIndexRequired: e.target.checked })
                }
              />
              Subject-Specific Index Required
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.isLanguageProgramme}
                onChange={(e) =>
                  setEditForm({ ...editForm, isLanguageProgramme: e.target.checked })
                }
              />
              Language Programme
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.isProfessionalProgramme}
                onChange={(e) =>
                  setEditForm({ ...editForm, isProfessionalProgramme: e.target.checked })
                }
              />
              Professional Programme
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setEditingCourse(null)}>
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
