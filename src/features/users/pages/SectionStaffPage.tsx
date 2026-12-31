import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { formatDateTimeIST } from '@/lib/formatters';
import { usersApi, type UserListItem } from '../api/users.api';
import {
  rolesPermissionsApi,
  type PermissionItem,
} from '@/features/roles-permissions/api/roles-permissions.api';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { UserStatusBadge } from '../components/UserStatusBadge';

/**
 * 3.4 Section Module Functional Capabilities mapped to exact backend permission codes.
 * Only these 9 Section Module capabilities are exposed for Section Staff —
 * Super Admin-only modules (academic_streams, academic_subjects, users, roles, settings, etc.)
 * are excluded.
 */
const SECTION_MODULE_CAPABILITIES: Array<{
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  permissions: string[];
}> = [
  {
    id: 'live_stats',
    label: 'Live Admission Statistics',
    shortLabel: 'Live Stats',
    description: 'View live section dashboard, admission statistics, work queue & reports.',
    permissions: [
      'dashboard.read',
      'admission_reports.view',
      'section.dashboard.view',
      'section.statistics.view',
      'section.work_queue.view',
      'section.reports.export',
    ],
  },
  {
    id: 'verify_edit_profiles',
    label: 'Verify & Edit Student Profiles',
    shortLabel: 'Student Profiles',
    description: 'Search, verify, and perform controlled edits on student profiles & applications.',
    permissions: [
      'section.dashboard.view',
      'section.students.view',
      'section.students.verify',
      'section.students.edit',
      'applications.read',
      'applications.search',
      'applications.view_documents',
      'student_profiles.read',
      'student_profiles.search',
    ],
  },
  {
    id: 'correction_requests',
    label: 'Process Correction Requests',
    shortLabel: 'Corrections',
    description: 'Review, approve, or reject student data correction requests.',
    permissions: ['section.dashboard.view', 'section.corrections.process'],
  },
  {
    id: 'handle_refunds',
    label: 'Handle Refunds',
    shortLabel: 'Refunds',
    description: 'Review, process, and reconcile student admission fee refunds.',
    permissions: [
      'section.dashboard.view',
      'section.refunds.view',
      'section.refunds.process',
      'payment.view_university_scope',
      'payment.reconcile',
    ],
  },
  {
    id: 'colleges_programmes',
    label: 'Manage Affiliated Colleges & Programmes',
    shortLabel: 'Colleges & Courses',
    description: 'Create, edit, and manage affiliated colleges, programmes & offerings.',
    permissions: [
      'colleges.read',
      'colleges.create',
      'colleges.update',
      'colleges.change_status',
      'courses.read',
      'courses.create',
      'courses.update',
      'courses.change_status',
      'college_course_offerings.read',
      'college_course_offerings.create',
      'college_course_offerings.update',
      'affiliations.read',
    ],
  },
  {
    id: 'trial_registration',
    label: 'Trial Student Registration',
    shortLabel: 'Trial Reg.',
    description: 'Run isolated sandbox trial student registrations without affecting live data.',
    permissions: ['section.dashboard.view', 'section.trial_registration.manage'],
  },
  {
    id: 'readmit_reconsider_memos',
    label: 'Issue Re-Admit & Reconsider Memos',
    shortLabel: 'Re-Admit Memos',
    description: 'Issue & approve re-admit/reconsider memos and resolve defect memos.',
    permissions: [
      'section.dashboard.view',
      'section.memos.issue',
      'section.memos.approve',
      'defect_memo.view',
      'defect_memo.resolve',
    ],
  },
  {
    id: 'seat_matrices',
    label: 'Verify & Update Seat Matrices',
    shortLabel: 'Seat Matrices',
    description: 'Review, generate, verify, adjust, and update category seat matrices.',
    permissions: [
      'seat_matrix.view',
      'seat_matrix.generate',
      'seat_matrix.validate',
      'seat_matrix.submit',
      'seat_matrix.approve',
      'seat_matrix.adjust.request',
      'seat_matrix.adjust.approve',
      'seat_matrix.publish',
    ],
  },
  {
    id: 'spot_vacancies',
    label: 'Update Vacancies During Spot Admissions',
    shortLabel: 'Spot Vacancies',
    description: 'Monitor & update seat vacancies and manage spot admission sessions.',
    permissions: [
      'college.vacancy.view',
      'college.spot_admission.configure',
      'college.spot_admission.manage',
      'college.students.view',
      'allotment.vacancy.view',
    ],
  },
  {
    id: 'section_messages',
    label: 'Section Messages',
    shortLabel: 'Messages',
    description: 'View, send, and reply to College ↔ Section and Admin ↔ Section Staff messages.',
    permissions: ['college.messages.manage'],
  },
];

const SECTION_ALLOWED_PERMISSION_CODES: string[] = Array.from(
  new Set(SECTION_MODULE_CAPABILITIES.flatMap((cap) => cap.permissions)),
);

const SECTION_ALLOWED_PERMISSION_SET = new Set<string>(SECTION_ALLOWED_PERMISSION_CODES);

const SECTION_DASHBOARD_DEPENDENT_PERMS = new Set<string>(
  SECTION_MODULE_CAPABILITIES.filter((cap) =>
    cap.permissions.includes('section.dashboard.view'),
  ).flatMap((cap) => cap.permissions.filter((p) => p !== 'section.dashboard.view')),
);

function normalizeSectionPermissions(perms: Iterable<string>): string[] {
  const filtered = new Set<string>();
  for (const code of perms) {
    if (SECTION_ALLOWED_PERMISSION_SET.has(code) && code !== 'section.dashboard.view') {
      filtered.add(code);
    }
  }
  const needsSectionDashboard = Array.from(filtered).some((code) =>
    SECTION_DASHBOARD_DEPENDENT_PERMS.has(code),
  );
  if (needsSectionDashboard) {
    filtered.add('section.dashboard.view');
  }
  return Array.from(filtered);
}

export function SectionStaffPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.USERS_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.USERS_UPDATE);
  const canActivate = hasPermission(user, PERMISSIONS.USERS_ACTIVATE);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');

  // Create Section Staff Modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
  });
  const [createSelectedPerms, setCreateSelectedPerms] = React.useState<Set<string>>(
    () => new Set(SECTION_ALLOWED_PERMISSION_CODES),
  );

  // Edit Staff Details Modal
  const [editingStaff, setEditingStaff] = React.useState<UserListItem | null>(null);
  const [editForm, setEditForm] = React.useState({
    fullName: '',
    email: '',
    mobile: '',
  });

  // Manage Individual Permissions Modal
  const [permStaff, setPermStaff] = React.useState<UserListItem | null>(null);
  const [selectedPerms, setSelectedPerms] = React.useState<Set<string>>(new Set());
  const [expandedCapId, setExpandedCapId] = React.useState<string | null>(null);

  const staffQuery = useQuery({
    queryKey: ['section-staff', { search, statusFilter }],
    queryFn: () =>
      usersApi.list({
        page: 1,
        limit: 100,
        role: 'SECTION_STAFF',
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      }),
  });

  const allPermissionsQuery = useQuery({
    queryKey: ['permissions', 'all'],
    queryFn: rolesPermissionsApi.listPermissions,
    staleTime: 5 * 60 * 1000,
  });

  const permissionMetaByCode = React.useMemo(() => {
    const map = new Map<string, PermissionItem>();
    for (const p of allPermissionsQuery.data ?? []) {
      map.set(p.code, p);
    }
    return map;
  }, [allPermissionsQuery.data]);

  const staffList = staffQuery.data?.items ?? [];
  const activeCount = staffList.filter((s) => s.status === 'ACTIVE').length;
  const customCount = staffList.filter((s) => s.hasCustomPermissions).length;
  const inactiveCount = staffList.filter((s) => s.status !== 'ACTIVE').length;

  const createMutation = useMutation({
    mutationFn: () =>
      usersApi.create({
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim() || undefined,
        mobile: createForm.mobile.trim() || undefined,
        password: createForm.password,
        roleCodes: ['SECTION_STAFF'],
        permissionCodes: normalizeSectionPermissions(createSelectedPerms),
      }),
    onSuccess: () => {
      toast.success('Section Staff member created successfully.');
      queryClient.invalidateQueries({ queryKey: ['section-staff'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setCreateOpen(false);
      setCreateForm({
        fullName: '',
        email: '',
        mobile: '',
        password: '',
      });
      setCreateSelectedPerms(new Set(SECTION_ALLOWED_PERMISSION_CODES));
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateDetailsMutation = useMutation({
    mutationFn: () => {
      if (!editingStaff) throw new Error('No staff selected.');
      return usersApi.update(editingStaff.publicId, {
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim() || undefined,
        mobile: editForm.mobile.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Section Staff details updated.');
      queryClient.invalidateQueries({ queryKey: ['section-staff'] });
      setEditingStaff(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ publicId, status }: { publicId: string; status: 'ACTIVE' | 'INACTIVE' }) =>
      usersApi.updateStatus(publicId, status),
    onSuccess: (_, vars) => {
      toast.success(
        vars.status === 'ACTIVE'
          ? 'Section Staff activated.'
          : 'Section Staff deactivated.',
      );
      queryClient.invalidateQueries({ queryKey: ['section-staff'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const savePermissionsMutation = useMutation({
    mutationFn: ({
      publicId,
      permissionCodes,
    }: {
      publicId: string;
      permissionCodes: string[];
    }) =>
      usersApi.assignPermissions(publicId, {
        permissionCodes,
      }),
    onSuccess: () => {
      toast.success('Section Staff permissions updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['section-staff'] });
      setPermStaff(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const openPermissionsModal = (staff: UserListItem) => {
    setPermStaff(staff);
    setSelectedPerms(new Set(normalizeSectionPermissions(staff.permissions ?? [])));
    setExpandedCapId(null);
  };

  const openEditModal = (staff: UserListItem) => {
    setEditingStaff(staff);
    setEditForm({
      fullName: staff.fullName,
      email: staff.email ?? '',
      mobile: staff.mobile ?? '',
    });
  };

  const togglePerm = (code: string) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return new Set(normalizeSectionPermissions(next));
    });
  };

  const summarizeCapabilities = (perms: string[] = []) => {
    const permSet = new Set(perms);
    return SECTION_MODULE_CAPABILITIES.filter((cap) => {
      const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
      const matched = core.filter((p) => permSet.has(p)).length;
      return matched > 0 && matched >= Math.ceil(core.length / 2);
    });
  };

  const toggleCapabilityInSet = (
    capPerms: string[],
    currentSet: Set<string>,
  ): Set<string> => {
    const next = new Set(currentSet);
    const core = capPerms.filter((p) => p !== 'section.dashboard.view');
    const allEnabled = core.every((p) => next.has(p));
    if (allEnabled) {
      for (const p of core) next.delete(p);
    } else {
      for (const p of capPerms) next.add(p);
    }
    return new Set(normalizeSectionPermissions(next));
  };

  const enabledCapabilityCount = React.useMemo(() => {
    return SECTION_MODULE_CAPABILITIES.filter((cap) => {
      const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
      return core.every((p) => selectedPerms.has(p));
    }).length;
  }, [selectedPerms]);

  const createEnabledCapabilityCount = React.useMemo(() => {
    return SECTION_MODULE_CAPABILITIES.filter((cap) => {
      const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
      return core.every((p) => createSelectedPerms.has(p));
    }).length;
  }, [createSelectedPerms]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Section Staff & Individual Permissions"
        description="Manage University Section Staff accounts and assign only the 9 Section Module capabilities per officer. Super Admin system modules remain restricted."
        actions={
          canCreate && (
            <Button
              onClick={() => {
                setCreateSelectedPerms(new Set(SECTION_ALLOWED_PERMISSION_CODES));
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Section Staff
            </Button>
          )
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Section Staff
              </p>
              <UserCog className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {staffList.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Staff
              </p>
              <UserCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
              {activeCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-teal-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Custom Permission Profiles
              </p>
              <ShieldCheck className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-teal-700">
              {customCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Inactive / Locked
              </p>
              <UserX className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-amber-700">
              {inactiveCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Staff List Card */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Section Staff Directory ({staffList.length})
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Each Section Staff officer can be granted any subset of the 9 Section Module capabilities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, mobile..."
                className="h-9 w-56 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="LOCKED">Locked</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {staffQuery.isLoading ? (
            <div className="p-5">
              <TableSkeleton rows={5} />
            </div>
          ) : staffList.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<UserCog className="h-5 w-5" />}
                title="No Section Staff found"
                description="Create a Section Staff account and assign their Section Module capabilities."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-4 py-3">Staff Officer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Access Summary</th>
                    <th className="px-4 py-3">Section Module Capabilities</th>
                    <th className="px-4 py-3">Last Login</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffList.map((staff) => {
                    const enabledCaps = summarizeCapabilities(staff.permissions);
                    return (
                      <tr key={staff.publicId}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{staff.fullName}</p>
                          <p className="text-[11px] text-slate-500">
                            {staff.email || '—'} {staff.mobile ? `· ${staff.mobile}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <UserStatusBadge status={staff.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={enabledCaps.length > 0 ? 'accent' : 'muted'}>
                              {enabledCaps.length} / {SECTION_MODULE_CAPABILITIES.length} capabilities
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {enabledCaps.length === 0 ? (
                              <span className="text-slate-400">No section capabilities</span>
                            ) : (
                              enabledCaps.map((cap) => (
                                <span
                                  key={cap.id}
                                  className="rounded-md border border-teal-200/80 bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800"
                                >
                                  {cap.shortLabel}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {staff.lastLoginAt ? formatDateTimeIST(staff.lastLoginAt) : 'Never'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canUpdate && (
                              <Button
                                size="sm"
                                variant="accent"
                                onClick={() => openPermissionsModal(staff)}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                Permissions
                              </Button>
                            )}
                            {canUpdate && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(staff)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            )}
                            {canActivate && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={statusMutation.isPending}
                                onClick={() =>
                                  statusMutation.mutate({
                                    publicId: staff.publicId,
                                    status: staff.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                  })
                                }
                              >
                                {staff.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* =====================================================================
          MODAL 1: MANAGE INDIVIDUAL SECTION STAFF PERMISSIONS (9 CAPABILITIES ONLY)
      ===================================================================== */}
      <Modal
        open={Boolean(permStaff)}
        onClose={() => setPermStaff(null)}
        title={`Section Module Permissions — ${permStaff?.fullName ?? ''}`}
        description="Enable or disable Section Module capabilities for this officer. Super Admin system modules are excluded."
        maxWidthClass="max-w-4xl"
      >
        {permStaff && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Shield className="h-4 w-4 text-accent" />
                <span className="font-semibold text-slate-900">
                  Enabled: {enabledCapabilityCount} / {SECTION_MODULE_CAPABILITIES.length} Section Module Capabilities
                </span>
                <span className="text-slate-500">
                  ({selectedPerms.size} / {SECTION_ALLOWED_PERMISSION_CODES.length} permissions)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSelectedPerms(new Set(SECTION_ALLOWED_PERMISSION_CODES))
                  }
                >
                  Select All
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedPerms(new Set())}
                >
                  Clear All
                </Button>
              </div>
            </div>

            {/* 9 Section Module Capabilities Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SECTION_MODULE_CAPABILITIES.map((cap) => {
                const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
                const matched = core.filter((p) => selectedPerms.has(p)).length;
                const isFullyOn = matched === core.length;
                const isPartial = matched > 0 && !isFullyOn;
                const isExpanded = expandedCapId === cap.id;

                return (
                  <div
                    key={cap.id}
                    className={`flex flex-col justify-between rounded-xl border p-3 transition-all ${
                      isFullyOn
                        ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500/25'
                        : isPartial
                          ? 'border-amber-300 bg-amber-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPerms((prev) => toggleCapabilityInSet(cap.permissions, prev))
                      }
                      className="text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{cap.label}</span>
                        <Badge variant={isFullyOn ? 'success' : isPartial ? 'warning' : 'muted'}>
                          {matched}/{core.length}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                        {cap.description}
                      </p>
                    </button>

                    <div className="mt-2.5 border-t border-slate-200/70 pt-2">
                      <button
                        type="button"
                        onClick={() => setExpandedCapId(isExpanded ? null : cap.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            Hide permissions
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            Fine-tune ({matched}/{core.length})
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-1.5">
                          {core.map((code) => {
                            const meta = permissionMetaByCode.get(code);
                            const checked = selectedPerms.has(code);
                            return (
                              <label
                                key={code}
                                className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200/80 bg-white/90 px-2 py-1.5 text-[11px]"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePerm(code)}
                                  className="mt-0.5 rounded border-slate-300 text-accent focus:ring-accent"
                                />
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-800">
                                    {meta?.name ?? code}
                                  </p>
                                  <p className="truncate font-mono text-[10px] text-slate-400">
                                    {code}
                                  </p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
              <Button variant="secondary" onClick={() => setPermStaff(null)}>
                Cancel
              </Button>
              <Button
                loading={savePermissionsMutation.isPending}
                onClick={() =>
                  savePermissionsMutation.mutate({
                    publicId: permStaff.publicId,
                    permissionCodes: normalizeSectionPermissions(selectedPerms),
                  })
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Section Permissions
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* =====================================================================
          MODAL 2: ADD SECTION STAFF
      ===================================================================== */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Section Staff Officer"
        description="Create a new SECTION_STAFF account and select which of the 9 Section Module capabilities they can access."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Full Name *"
              placeholder="e.g. Anitha K."
              value={createForm.fullName}
              onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
            />
            <Input
              label="Email *"
              type="email"
              placeholder="staff@kannuruniversity.ac.in"
              value={createForm.email}
              onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
            />
            <Input
              label="Mobile (Optional)"
              placeholder="9876543210"
              value={createForm.mobile}
              onChange={(e) => setCreateForm((f) => ({ ...f, mobile: e.target.value }))}
            />
            <Input
              label="Initial Password * (min 10 chars)"
              type="password"
              placeholder="Strong password..."
              value={createForm.password}
              onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                Section Module Capabilities ({createEnabledCapabilityCount} / {SECTION_MODULE_CAPABILITIES.length} selected)
              </p>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCreateSelectedPerms(new Set(SECTION_ALLOWED_PERMISSION_CODES))
                  }
                >
                  Select All
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCreateSelectedPerms(new Set())}
                >
                  Clear All
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {SECTION_MODULE_CAPABILITIES.map((cap) => {
                const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
                const matched = core.filter((p) => createSelectedPerms.has(p)).length;
                const isOn = matched === core.length;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() =>
                      setCreateSelectedPerms((prev) =>
                        toggleCapabilityInSet(cap.permissions, prev),
                      )
                    }
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      isOn
                        ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900">{cap.label}</span>
                      <Badge variant={isOn ? 'success' : 'muted'}>
                        {matched}/{core.length}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[10px] leading-snug text-slate-500">
                      {cap.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createMutation.isPending}
              disabled={
                !createForm.fullName.trim() ||
                (!createForm.email.trim() && !createForm.mobile.trim()) ||
                createForm.password.length < 10
              }
              onClick={() => createMutation.mutate()}
            >
              <Plus className="h-4 w-4" />
              Create Section Staff
            </Button>
          </div>
        </div>
      </Modal>

      {/* =====================================================================
          MODAL 3: EDIT STAFF DETAILS
      ===================================================================== */}
      <Modal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={`Edit Section Staff — ${editingStaff?.fullName ?? ''}`}
      >
        <div className="space-y-3">
          <Input
            label="Full Name *"
            value={editForm.fullName}
            onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
          />
          <Input
            label="Email"
            type="email"
            value={editForm.email}
            onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
          />
          <Input
            label="Mobile"
            value={editForm.mobile}
            onChange={(e) => setEditForm((f) => ({ ...f, mobile: e.target.value }))}
          />
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button variant="secondary" onClick={() => setEditingStaff(null)}>
              Cancel
            </Button>
            <Button
              loading={updateDetailsMutation.isPending}
              disabled={!editForm.fullName.trim()}
              onClick={() => updateDetailsMutation.mutate()}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
