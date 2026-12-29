import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CheckCircle2, Pencil, Plus, PowerOff, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  collegesApi,
  type CollegeItem,
  type CollegeStatus,
} from '../api/colleges.api';
import { EditCollegeModal } from '../components/EditCollegeModal';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { KERALA_DISTRICTS, getTaluksByDistrict } from '@/constants/kerala-locations';

export function CollegesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(user, PERMISSIONS.COLLEGES_CREATE);
  const canUpdate = hasPermission(user, PERMISSIONS.COLLEGES_UPDATE);
  const canChangeStatus = hasPermission(user, PERMISSIONS.COLLEGES_CHANGE_STATUS);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [district, setDistrict] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [capFilter, setCapFilter] = React.useState('');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingCollege, setEditingCollege] = React.useState<CollegeItem | null>(null);
  const [togglingPublicId, setTogglingPublicId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    collegeCode: '',
    name: '',
    shortName: '',
    collegeTypePublicId: '',
    managementTypePublicId: '',
    minorityStatus: false,
    minorityTypePublicId: '',
    managingCommunity: '',
    addressLine1: '',
    pinCode: '',
    district: 'Kannur',
    taluk: '',
    officialEmail: '',
    officialPhone: '',
    principalName: '',
    participatesInCap: true,
    hasManagementRoute: false,
    hasCommunityRoute: false,
    adminFullName: '',
    adminEmail: '',
    adminMobile: '',
    adminPassword: '',
    adminConfirmPassword: '',
  });

  const collegeTypesQuery = useQuery({
    queryKey: ['college-types'],
    queryFn: collegesApi.listCollegeTypes,
  });
  const managementTypesQuery = useQuery({
    queryKey: ['management-types'],
    queryFn: collegesApi.listManagementTypes,
  });
  const minorityTypesQuery = useQuery({
    queryKey: ['minority-types'],
    queryFn: collegesApi.listMinorityTypes,
  });

  const collegesQuery = useQuery({
    queryKey: ['colleges', { page, search, district, typeFilter, statusFilter, capFilter }],
    queryFn: () =>
      collegesApi.list({
        page,
        limit: 15,
        search: search.trim() || undefined,
        district: district.trim() || undefined,
        collegeTypePublicId: typeFilter || undefined,
        status: statusFilter || undefined,
        participatesInCap: capFilter || undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (form.adminPassword.length < 8) {
        throw new Error('College Admin password must be at least 8 characters.');
      }
      if (form.adminPassword !== form.adminConfirmPassword) {
        throw new Error('College Admin password and confirm password do not match.');
      }
      const {
        adminFullName,
        adminEmail,
        adminMobile,
        adminPassword,
        adminConfirmPassword: _confirm,
        ...collegePayload
      } = form;
      void _confirm;
      return collegesApi.create({
        ...collegePayload,
        managementTypePublicId: collegePayload.managementTypePublicId || undefined,
        minorityTypePublicId: collegePayload.minorityStatus
          ? collegePayload.minorityTypePublicId || undefined
          : undefined,
        collegeAdmin: {
          fullName: adminFullName.trim(),
          email: adminEmail.trim(),
          mobile: adminMobile.trim() || undefined,
          password: adminPassword,
        },
      });
    },
    onSuccess: () => {
      toast.success('College and College Administrator login created successfully.');
      queryClient.invalidateQueries({ queryKey: ['colleges'] });
      setCreateOpen(false);
      setForm((prev) => ({
        ...prev,
        collegeCode: '',
        name: '',
        shortName: '',
        addressLine1: '',
        pinCode: '',
        officialEmail: '',
        officialPhone: '',
        principalName: '',
        adminFullName: '',
        adminEmail: '',
        adminMobile: '',
        adminPassword: '',
        adminConfirmPassword: '',
      }));
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ publicId, status }: { publicId: string; status: CollegeStatus }) => {
      setTogglingPublicId(publicId);
      return collegesApi.updateStatus(publicId, status);
    },
    onSuccess: (updated) => {
      toast.success(
        `${updated.name} is now ${updated.status}.${
          updated.status === 'ACTIVE'
            ? ' It will appear in student apply options.'
            : ' It is hidden from student apply options.'
        }`,
      );
      queryClient.invalidateQueries({ queryKey: ['colleges'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
    onSettled: () => setTogglingPublicId(null),
  });

  return (
    <div>
      <PageHeader
        title="Colleges"
        description="Authoritative directory of affiliated colleges, classifications, and admission route participation."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Add College
            </Button>
          )
        }
      />

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-border p-4 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search college name or code..."
              className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">All Districts</option>
            {KERALA_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">All Types</option>
            {(collegeTypesQuery.data || []).map((t) => (
              <option key={t.publicId} value={t.publicId}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={capFilter}
            onChange={(e) => {
              setCapFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">CAP: All</option>
            <option value="true">CAP Enabled</option>
            <option value="false">Non-CAP</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm md:col-span-2"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {collegesQuery.isLoading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : collegesQuery.isError ? (
          <div className="p-4">
            <ErrorState onRetry={() => collegesQuery.refetch()} />
          </div>
        ) : !collegesQuery.data || collegesQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Building2 className="h-5 w-5" />}
              title="No colleges configured"
              description="Add affiliated colleges to map programmes, affiliations, and annual sanctioned intakes."
              action={
                canCreate && (
                  <Button size="sm" onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Add College
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-4 py-3">College</th>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Type &amp; Management</th>
                    <th className="px-4 py-3">CAP / Routes</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {collegesQuery.data.items.map((col) => (
                    <tr key={col.publicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          to={`/colleges/${col.publicId}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {col.name}
                        </Link>
                        <p className="font-mono text-xs text-foreground-muted">
                          {col.collegeCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {col.district}
                        {col.taluk ? `, ${col.taluk}` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">
                          {col.collegeType?.name || '—'}
                        </p>
                        <p className="text-foreground-muted">
                          {col.managementType?.name || '—'}
                          {col.minorityStatus ? ' · Minority' : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {col.participatesInCap && <Badge variant="accent">CAP</Badge>}
                          {col.hasManagementRoute && <Badge variant="default">Mgmt</Badge>}
                          {col.hasCommunityRoute && <Badge variant="default">Community</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            col.status === 'ACTIVE'
                              ? 'success'
                              : col.status === 'INACTIVE' || col.status === 'ARCHIVED'
                                ? 'muted'
                                : 'warning'
                          }
                        >
                          {col.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canUpdate && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingCollege(col)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          )}
                          {canChangeStatus && (
                            <Button
                              type="button"
                              variant={col.status === 'ACTIVE' ? 'outline' : 'primary'}
                              size="sm"
                              loading={togglingPublicId === col.publicId}
                              onClick={() =>
                                statusMutation.mutate({
                                  publicId: col.publicId,
                                  status: col.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                })
                              }
                            >
                              {col.status === 'ACTIVE' ? (
                                <>
                                  <PowerOff className="h-3.5 w-3.5" />
                                  Inactive
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Active
                                </>
                              )}
                            </Button>
                          )}
                          <Link to={`/colleges/${col.publicId}`}>
                            <Button variant="outline" size="sm">
                              Manage
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={collegesQuery.data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Affiliated College"
        description="Enter institutional identity, classification, location, and admission routes."
        maxWidthClass="max-w-2xl"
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
              label="College Code"
              placeholder="e.g., KU-COL-001"
              value={form.collegeCode}
              onChange={(e) => setForm({ ...form, collegeCode: e.target.value.toUpperCase() })}
              required
            />
            <Input
              label="College Name"
              placeholder="Full official name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Select
              label="College Type"
              value={form.collegeTypePublicId}
              onChange={(e) => setForm({ ...form, collegeTypePublicId: e.target.value })}
              required
            >
              <option value="">Select college type...</option>
              {(collegeTypesQuery.data || [])
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.publicId} value={t.publicId}>
                    {t.name}
                  </option>
                ))}
            </Select>
            <Select
              label="Management Type"
              value={form.managementTypePublicId}
              onChange={(e) => setForm({ ...form, managementTypePublicId: e.target.value })}
            >
              <option value="">Select management type...</option>
              {(managementTypesQuery.data || [])
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.publicId} value={t.publicId}>
                    {t.name}
                  </option>
                ))}
            </Select>
          </div>

          <div className="rounded-md border border-border bg-slate-50/70 p-3 space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.minorityStatus}
                onChange={(e) => setForm({ ...form, minorityStatus: e.target.checked })}
              />
              Minority Educational Institution
            </label>
            {form.minorityStatus && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Minority Community"
                  value={form.minorityTypePublicId}
                  onChange={(e) => setForm({ ...form, minorityTypePublicId: e.target.value })}
                >
                  <option value="">Select minority type...</option>
                  {(minorityTypesQuery.data || []).map((m) => (
                    <option key={m.publicId} value={m.publicId}>
                      {m.name}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Managing Community / Society"
                  value={form.managingCommunity}
                  onChange={(e) => setForm({ ...form, managingCommunity: e.target.value })}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Address Line 1"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              required
            />
            <Input
              label="PIN Code"
              value={form.pinCode}
              onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
              required
            />
            <Select
              label="District"
              value={form.district}
              onChange={(e) => {
                const nextDistrict = e.target.value;
                const validTaluks = getTaluksByDistrict(nextDistrict);
                setForm({
                  ...form,
                  district: nextDistrict,
                  taluk: validTaluks.includes(form.taluk) ? form.taluk : '',
                });
              }}
              required
            >
              <option value="">Select district...</option>
              {KERALA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              label="Taluk"
              value={form.taluk}
              onChange={(e) => setForm({ ...form, taluk: e.target.value })}
              disabled={!form.district}
            >
              <option value="">
                {form.district ? 'Select taluk...' : 'Select district first...'}
              </option>
              {getTaluksByDistrict(form.district).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              label="Official Email"
              type="email"
              value={form.officialEmail}
              onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
              required
            />
            <Input
              label="Official Phone"
              value={form.officialPhone}
              onChange={(e) => setForm({ ...form, officialPhone: e.target.value })}
              required
            />
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.participatesInCap}
                onChange={(e) => setForm({ ...form, participatesInCap: e.target.checked })}
              />
              Participates in CAP
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.hasManagementRoute}
                onChange={(e) => setForm({ ...form, hasManagementRoute: e.target.checked })}
              />
              Management Route
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.hasCommunityRoute}
                onChange={(e) => setForm({ ...form, hasCommunityRoute: e.target.checked })}
              />
              Community Route
            </label>
          </div>

          <div className="rounded-md border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                College Administrator Login Setup (Required)
              </h3>
              <p className="text-xs text-foreground-muted">
                Creates the primary College Admin account automatically linked to this college.
                The College Admin can then create and manage College Staff accounts from the College Portal.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="College Admin Full Name"
                placeholder="e.g., Dr. Rajan Nair"
                value={form.adminFullName}
                onChange={(e) => setForm({ ...form, adminFullName: e.target.value })}
                required
              />
              <Input
                label="College Admin Login Email"
                type="email"
                placeholder="admin@college.ac.in"
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                required
              />
              <Input
                label="College Admin Mobile (Optional)"
                placeholder="e.g., 9847012345"
                value={form.adminMobile}
                onChange={(e) => setForm({ ...form, adminMobile: e.target.value })}
              />
              <div className="hidden sm:block" />
              <Input
                label="Login Password (min 8 chars)"
                type="password"
                placeholder="Enter password"
                value={form.adminPassword}
                onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                minLength={8}
                required
              />
              <Input
                label="Confirm Login Password"
                type="password"
                placeholder="Re-enter password"
                value={form.adminConfirmPassword}
                onChange={(e) => setForm({ ...form, adminConfirmPassword: e.target.value })}
                minLength={8}
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Register College
            </Button>
          </div>
        </form>
      </Modal>

      <EditCollegeModal
        college={editingCollege}
        canChangeStatus={canChangeStatus}
        onClose={() => setEditingCollege(null)}
      />
    </div>
  );
}
