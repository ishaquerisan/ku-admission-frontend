import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  RotateCcw,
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
 * Admin can toggle any combination of these 9 capabilities per individual Section Staff officer.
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
];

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
    useCustomPermissions: false,
  });
  const [createSelectedPerms, setCreateSelectedPerms] = React.useState<string[]>([]);
  const [createPermSearch, setCreatePermSearch] = React.useState('');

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
  const [permSearch, setPermSearch] = React.useState('');
  const [permModuleFilter, setPermModuleFilter] = React.useState('ALL');
  const [showAssignedOnly, setShowAssignedOnly] = React.useState(false);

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

  const rolesQuery = useQuery({
    queryKey: ['roles', 'all'],
    queryFn: rolesPermissionsApi.listRoles,
    staleTime: 5 * 60 * 1000,
  });

  const sectionStaffRole = React.useMemo(
    () => (rolesQuery.data ?? []).find((r) => r.code === 'SECTION_STAFF'),
    [rolesQuery.data],
  );

  const sectionStaffRoleDetailQuery = useQuery({
    queryKey: ['roles', sectionStaffRole?.publicId],
    queryFn: () => rolesPermissionsApi.getRole(sectionStaffRole!.publicId),
    enabled: Boolean(sectionStaffRole?.publicId),
    staleTime: 5 * 60 * 1000,
  });

  const defaultSectionRolePerms = React.useMemo(
    () => (sectionStaffRoleDetailQuery.data?.permissions ?? []).map((p) => p.code),
    [sectionStaffRoleDetailQuery.data],
  );

  // Only show Section Staff scoped permissions (not system-wide Super Admin permissions)
  const sectionStaffPermissions = React.useMemo(() => {
    const rolePerms = sectionStaffRoleDetailQuery.data?.permissions ?? [];
    if (rolePerms.length > 0) return rolePerms;
    return allPermissionsQuery.data ?? [];
  }, [sectionStaffRoleDetailQuery.data, allPermissionsQuery.data]);

  const groupedPermissions = React.useMemo(() => {
    const perms = sectionStaffPermissions;
    const groups = new Map<string, PermissionItem[]>();
    for (const p of perms) {
      const mod = p.module || 'general';
      const arr = groups.get(mod) ?? [];
      arr.push(p);
      groups.set(mod, arr);
    }
    return Array.from(groups.entries())
      .map(([module, items]) => ({
        module,
        items: items.sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.module.localeCompare(b.module));
  }, [sectionStaffPermissions]);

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
        permissionCodes: createForm.useCustomPermissions
          ? createSelectedPerms
          : undefined,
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
        useCustomPermissions: false,
      });
      setCreateSelectedPerms([]);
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
      resetToRoleDefaults,
    }: {
      publicId: string;
      permissionCodes?: string[];
      resetToRoleDefaults?: boolean;
    }) =>
      usersApi.assignPermissions(publicId, {
        permissionCodes,
        resetToRoleDefaults,
      }),
    onSuccess: (_, vars) => {
      toast.success(
        vars.resetToRoleDefaults
          ? 'Permissions reset to SECTION_STAFF role defaults.'
          : 'Individual staff permissions updated successfully.',
      );
      queryClient.invalidateQueries({ queryKey: ['section-staff'] });
      setPermStaff(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const openPermissionsModal = (staff: UserListItem) => {
    setPermStaff(staff);
    setSelectedPerms(new Set(staff.permissions ?? []));
    setPermSearch('');
    setPermModuleFilter('ALL');
    setShowAssignedOnly(false);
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
      return next;
    });
  };

  const toggleModulePerms = (items: PermissionItem[], selectAll: boolean) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      for (const item of items) {
        if (selectAll) next.add(item.code);
        else next.delete(item.code);
      }
      return next;
    });
  };

  const filteredPermissionGroups = React.useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return groupedPermissions
      .filter((g) => permModuleFilter === 'ALL' || g.module === permModuleFilter)
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (showAssignedOnly && !selectedPerms.has(item.code)) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q) ||
            g.module.toLowerCase().includes(q) ||
            (item.description ?? '').toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [groupedPermissions, permModuleFilter, permSearch, showAssignedOnly, selectedPerms]);

  const filteredCreatePermGroups = React.useMemo(() => {
    const q = createPermSearch.trim().toLowerCase();
    return groupedPermissions
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q) ||
            g.module.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [groupedPermissions, createPermSearch]);

  const summarizeCapabilities = (perms: string[] = []) => {
    const permSet = new Set(perms);
    return SECTION_MODULE_CAPABILITIES.filter((cap) => {
      // Check core permissions (excluding shared dashboard.view) so badge accurately reflects capability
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
    return next;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Section Staff & Individual Permissions"
        description="View university Section Staff members and configure unique, per-staff permission sets tailored to each officer's duties."
        actions={
          canCreate && (
            <Button
              onClick={() => {
                setCreateSelectedPerms(defaultSectionRolePerms);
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
              Each Section Staff officer can have their own individual permissions independent of other staff.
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
                description="Create a Section Staff account and assign their individual permissions."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-4 py-3">Staff Officer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Permission Profile</th>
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
                            <Badge variant={staff.hasCustomPermissions ? 'accent' : 'default'}>
                              {staff.hasCustomPermissions ? 'Custom Permissions' : 'Role Defaults'}
                            </Badge>
                            <span className="font-mono text-[11px] font-semibold text-slate-600">
                              {staff.permissionCount ?? staff.permissions?.length ?? 0} perms
                            </span>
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
          MODAL 1: MANAGE INDIVIDUAL STAFF PERMISSIONS
      ===================================================================== */}
      <Modal
        open={Boolean(permStaff)}
        onClose={() => setPermStaff(null)}
        title={`Manage Permissions — ${permStaff?.fullName ?? ''}`}
        description="Check or uncheck any permissions for this specific Section Staff member. Changes take effect immediately on their account."
        maxWidthClass="max-w-4xl"
      >
        {permStaff && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Shield className="h-4 w-4 text-accent" />
                <span className="font-semibold text-slate-900">
                  Selected: {selectedPerms.size} / {sectionStaffPermissions.length} Section Staff permissions
                </span>
                <Badge variant={permStaff.hasCustomPermissions ? 'accent' : 'default'}>
                  {permStaff.hasCustomPermissions ? 'Currently Custom' : 'Currently Role Defaults'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedPerms(new Set(permStaff.rolePermissions ?? defaultSectionRolePerms))}
                >
                  Load Role Defaults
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

            {/* 3.4 Section Module — 9 Functional Capability Quick Toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Section Module Capabilities (One-Click Toggle)
                </p>
                <span className="text-[11px] text-slate-500">
                  Click any function to enable/disable all its permissions
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SECTION_MODULE_CAPABILITIES.map((cap) => {
                  const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
                  const matched = core.filter((p) => selectedPerms.has(p)).length;
                  const isFullyOn = matched === core.length;
                  const isPartial = matched > 0 && !isFullyOn;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() =>
                        setSelectedPerms((prev) => toggleCapabilityInSet(cap.permissions, prev))
                      }
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        isFullyOn
                          ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30'
                          : isPartial
                            ? 'border-amber-300 bg-amber-50/50'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900">{cap.label}</span>
                        <Badge variant={isFullyOn ? 'success' : isPartial ? 'warning' : 'muted'}>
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

            {/* Search & Module Filter */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Search permission by name, code, or module..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <select
                value={permModuleFilter}
                onChange={(e) => setPermModuleFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">All Modules ({groupedPermissions.length})</option>
                {groupedPermissions.map((g) => (
                  <option key={g.module} value={g.module}>
                    {g.module} ({g.items.length})
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={showAssignedOnly}
                  onChange={(e) => setShowAssignedOnly(e.target.checked)}
                />
                Assigned only
              </label>
            </div>

            {/* Module-Grouped Permission Matrix */}
            <div className="max-h-[46vh] space-y-3 overflow-y-auto pr-1">
              {filteredPermissionGroups.map((group) => {
                const assignedInGroup = group.items.filter((i) =>
                  selectedPerms.has(i.code),
                ).length;
                return (
                  <div
                    key={group.module}
                    className="rounded-xl border border-slate-200/90 bg-white p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                          {group.module}
                        </span>
                        <Badge variant={assignedInGroup > 0 ? 'accent' : 'muted'}>
                          {assignedInGroup} / {group.items.length}
                        </Badge>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleModulePerms(group.items, true)}
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          Select all
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => toggleModulePerms(group.items, false)}
                          className="text-[11px] font-semibold text-slate-500 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const checked = selectedPerms.has(item.code);
                        return (
                          <label
                            key={item.code}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                              checked
                                ? 'border-teal-300 bg-teal-50/40'
                                : 'border-slate-100 bg-slate-50/40 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePerm(item.code)}
                              className="mt-0.5 rounded border-slate-300 text-accent focus:ring-accent"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800">{item.name}</p>
                              <p className="truncate font-mono text-[10px] text-slate-500">
                                {item.code}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
              <Button
                variant="outline"
                disabled={savePermissionsMutation.isPending}
                onClick={() =>
                  savePermissionsMutation.mutate({
                    publicId: permStaff.publicId,
                    resetToRoleDefaults: true,
                  })
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Role Defaults
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setPermStaff(null)}>
                  Cancel
                </Button>
                <Button
                  loading={savePermissionsMutation.isPending}
                  onClick={() =>
                    savePermissionsMutation.mutate({
                      publicId: permStaff.publicId,
                      permissionCodes: Array.from(selectedPerms),
                    })
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Staff Permissions
                </Button>
              </div>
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
        description="Create a new SECTION_STAFF account with either default role permissions or a custom permission set."
        maxWidthClass="max-w-2xl"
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

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={createForm.useCustomPermissions}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setCreateForm((f) => ({ ...f, useCustomPermissions: checked }));
                  if (checked && createSelectedPerms.length === 0) {
                    setCreateSelectedPerms(defaultSectionRolePerms);
                  }
                }}
              />
              Assign custom individual permissions right now ({createSelectedPerms.length} selected)
            </label>

            {createForm.useCustomPermissions && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {SECTION_MODULE_CAPABILITIES.map((cap) => {
                    const currentSet = new Set(createSelectedPerms);
                    const core = cap.permissions.filter((p) => p !== 'section.dashboard.view');
                    const isOn = core.every((p) => currentSet.has(p));
                    return (
                      <button
                        key={cap.id}
                        type="button"
                        onClick={() =>
                          setCreateSelectedPerms(
                            Array.from(toggleCapabilityInSet(cap.permissions, currentSet)),
                          )
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          isOn
                            ? 'border-teal-500 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {cap.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="search"
                  value={createPermSearch}
                  onChange={(e) => setCreatePermSearch(e.target.value)}
                  placeholder="Filter individual permissions..."
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-accent focus:outline-none"
                />
                <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                  {filteredCreatePermGroups.map((group) => (
                    <div key={group.module} className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {group.module}
                      </p>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {group.items.map((item) => {
                          const checked = createSelectedPerms.includes(item.code);
                          return (
                            <label
                              key={item.code}
                              className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setCreateSelectedPerms((prev) =>
                                    prev.includes(item.code)
                                      ? prev.filter((c) => c !== item.code)
                                      : [...prev, item.code],
                                  )
                                }
                              />
                              <span className="truncate">{item.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
