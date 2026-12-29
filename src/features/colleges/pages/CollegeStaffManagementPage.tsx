import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { collegesApi, type CollegeStaffItem } from '../api/colleges.api';
import { extractErrorMessage } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';

export function CollegeStaffManagementPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingStaff, setEditingStaff] = React.useState<CollegeStaffItem | null>(null);

  const [createForm, setCreateForm] = React.useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });

  const [editForm, setEditForm] = React.useState({
    fullName: '',
    email: '',
    mobile: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
    password: '',
    confirmPassword: '',
  });

  const collegesQuery = useQuery({
    queryKey: ['college-portal', 'my-colleges'],
    queryFn: () => collegesApi.list({ page: 1, limit: 10 }),
  });

  const assignedCollege = collegesQuery.data?.items[0];
  const collegePublicId = assignedCollege?.publicId || '';

  const staffQuery = useQuery({
    queryKey: ['colleges', collegePublicId, 'staff'],
    queryFn: () => collegesApi.getStaff(collegePublicId),
    enabled: Boolean(collegePublicId),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (createForm.password.length < 8) {
        throw new Error('Password must be at least 8 characters.');
      }
      if (createForm.password !== createForm.confirmPassword) {
        throw new Error('Password and Confirm Password do not match.');
      }
      return collegesApi.createStaff(collegePublicId, {
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        mobile: createForm.mobile.trim() || undefined,
        password: createForm.password,
      });
    },
    onSuccess: () => {
      toast.success('College Staff account created successfully.');
      queryClient.invalidateQueries({ queryKey: ['colleges', collegePublicId, 'staff'] });
      setCreateOpen(false);
      setCreateForm({
        fullName: '',
        email: '',
        mobile: '',
        password: '',
        confirmPassword: '',
      });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingStaff) throw new Error('No staff selected.');
      if (editForm.password) {
        if (editForm.password.length < 8) {
          throw new Error('New password must be at least 8 characters.');
        }
        if (editForm.password !== editForm.confirmPassword) {
          throw new Error('New password and Confirm Password do not match.');
        }
      }
      return collegesApi.updateStaff(collegePublicId, editingStaff.userPublicId, {
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim(),
        mobile: editForm.mobile.trim(),
        status: editForm.status,
        password: editForm.password || undefined,
      });
    },
    onSuccess: () => {
      toast.success('College Staff details updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['colleges', collegePublicId, 'staff'] });
      setEditingStaff(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: (userPublicId: string) =>
      collegesApi.removeStaff(collegePublicId, userPublicId),
    onSuccess: () => {
      toast.success('College Staff account removed and deactivated.');
      queryClient.invalidateQueries({ queryKey: ['colleges', collegePublicId, 'staff'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const openEditModal = (staff: CollegeStaffItem) => {
    setEditingStaff(staff);
    setEditForm({
      fullName: staff.fullName,
      email: staff.email || '',
      mobile: staff.mobile || '',
      status: staff.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      password: '',
      confirmPassword: '',
    });
  };

  if (collegesQuery.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!assignedCollege) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-foreground-muted">
          No college is assigned to your account.
        </CardContent>
      </Card>
    );
  }

  const staffList = staffQuery.data || [];
  const activeCount = staffList.filter((m) => m.status === 'ACTIVE').length;
  const inactiveCount = staffList.length - activeCount;

  return (
    <div className="space-y-6">
      <PageHeader
        title="College Staff Management"
        description={`Create and manage College Staff login credentials for ${assignedCollege.name}. Staff have all college admission permissions except staff management.`}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Add College Staff
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-blue-500 bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-slate-500">Total College Accounts</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {staffList.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-500 bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-slate-500">Active Accounts</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {activeCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-slate-400 bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-slate-500">Deactivated Accounts</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-600">
              {inactiveCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
        {staffQuery.isLoading ? (
          <CardContent className="p-6">
            <Skeleton className="h-40 w-full" />
          </CardContent>
        ) : staffList.length === 0 ? (
          <CardContent className="p-6">
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No college staff added yet"
              description="Add College Staff accounts so your admission team can verify documents, issue defect memos, and record student joining."
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add College Staff
                </Button>
              }
            />
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Login Email / Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {staffList.map((member) => {
                  const isStaffRole =
                    member.roles.includes('COLLEGE_STAFF') && !member.isPrimary;
                  return (
                    <tr key={member.userPublicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-foreground">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                            {(member.fullName || 'S')
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((p) => p[0]?.toUpperCase())
                              .join('')}
                          </div>
                          <span>{member.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">{member.email || '—'}</p>
                        {member.mobile && (
                          <p className="text-foreground-muted">{member.mobile}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {member.isPrimary && <Badge variant="accent">College Admin</Badge>}
                          {member.roles.map((r) => (
                            <Badge key={r} variant="primary">
                              {r}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={member.status === 'ACTIVE' ? 'success' : 'muted'}>
                          {member.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isStaffRole ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(member)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit / Reset Password
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              loading={removeMutation.isPending}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove and deactivate staff account for ${member.fullName}?`,
                                  )
                                ) {
                                  removeMutation.mutate(member.userPublicId);
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-foreground-muted">
                            Primary Admin
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add College Staff"
        description="Set up login credentials for a College Staff member. You can update their details or password anytime."
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Full Name"
            placeholder="e.g., Meera Krishnan"
            value={createForm.fullName}
            onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
            required
          />
          <Input
            label="Login Email"
            type="email"
            placeholder="staff@college.ac.in"
            value={createForm.email}
            onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            required
          />
          <Input
            label="Mobile Number (Optional)"
            placeholder="e.g., 9847099999"
            value={createForm.mobile}
            onChange={(e) => setCreateForm({ ...createForm, mobile: e.target.value })}
          />
          <Input
            label="Password (min 8 characters)"
            type="password"
            value={createForm.password}
            onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
            minLength={8}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            value={createForm.confirmPassword}
            onChange={(e) =>
              setCreateForm({ ...createForm, confirmPassword: e.target.value })
            }
            minLength={8}
            required
          />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Staff Account
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title="Edit College Staff & Credentials"
        description="Update staff details, status, or set a new login password."
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Full Name"
            value={editForm.fullName}
            onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
            required
          />
          <Input
            label="Login Email"
            type="email"
            value={editForm.email}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            required
          />
          <Input
            label="Mobile Number"
            value={editForm.mobile}
            onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
          />
          <Select
            label="Account Status"
            value={editForm.status}
            onChange={(e) =>
              setEditForm({
                ...editForm,
                status: e.target.value as 'ACTIVE' | 'INACTIVE',
              })
            }
          >
            <option value="ACTIVE">Active (Can Sign In)</option>
            <option value="INACTIVE">Inactive (Blocked)</option>
          </Select>

          <div className="rounded-md border border-border bg-slate-50/70 p-3 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              Change Password (Leave blank to keep current password)
            </div>
            <Input
              label="New Password (min 8 characters)"
              type="password"
              value={editForm.password}
              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              minLength={8}
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={editForm.confirmPassword}
              onChange={(e) =>
                setEditForm({ ...editForm, confirmPassword: e.target.value })
              }
              minLength={8}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setEditingStaff(null)}>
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
