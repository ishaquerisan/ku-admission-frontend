import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  collegesApi,
  type CollegeItem,
  type CollegeStatus,
} from '../api/colleges.api';
import { extractErrorMessage } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { KERALA_DISTRICTS, getTaluksByDistrict } from '@/constants/kerala-locations';

interface EditCollegeModalProps {
  college: CollegeItem | null;
  canChangeStatus: boolean;
  onClose: () => void;
}

export function EditCollegeModal({
  college,
  canChangeStatus,
  onClose,
}: EditCollegeModalProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = React.useState({
    name: '',
    shortName: '',
    collegeTypePublicId: '',
    managementTypePublicId: '',
    minorityStatus: false,
    minorityTypePublicId: '',
    managingCommunity: '',
    addressLine1: '',
    addressLine2: '',
    pinCode: '',
    district: '',
    taluk: '',
    officialEmail: '',
    officialPhone: '',
    principalName: '',
    website: '',
    participatesInCap: true,
    hasManagementRoute: false,
    hasCommunityRoute: false,
    status: 'ACTIVE' as CollegeStatus,
    internalRemarks: '',
  });

  React.useEffect(() => {
    if (!college) return;
    setForm({
      name: college.name || '',
      shortName: college.shortName || '',
      collegeTypePublicId: college.collegeType?.publicId || '',
      managementTypePublicId: college.managementType?.publicId || '',
      minorityStatus: college.minorityStatus,
      minorityTypePublicId: college.minorityType?.publicId || '',
      managingCommunity: college.managingCommunity || '',
      addressLine1: college.addressLine1 || '',
      addressLine2: college.addressLine2 || '',
      pinCode: college.pinCode || '',
      district: college.district || '',
      taluk: college.taluk || '',
      officialEmail: college.officialEmail || '',
      officialPhone: college.officialPhone || '',
      principalName: college.principalName || '',
      website: college.website || '',
      participatesInCap: college.participatesInCap,
      hasManagementRoute: college.hasManagementRoute,
      hasCommunityRoute: college.hasCommunityRoute,
      status: college.status,
      internalRemarks: college.internalRemarks || '',
    });
  }, [college]);

  const collegeTypesQuery = useQuery({
    queryKey: ['college-types'],
    queryFn: collegesApi.listCollegeTypes,
    enabled: Boolean(college),
  });
  const managementTypesQuery = useQuery({
    queryKey: ['management-types'],
    queryFn: collegesApi.listManagementTypes,
    enabled: Boolean(college),
  });
  const minorityTypesQuery = useQuery({
    queryKey: ['minority-types'],
    queryFn: collegesApi.listMinorityTypes,
    enabled: Boolean(college),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!college) return;
      await collegesApi.update(college.publicId, {
        name: form.name,
        shortName: form.shortName,
        collegeTypePublicId: form.collegeTypePublicId || undefined,
        managementTypePublicId: form.managementTypePublicId || '',
        minorityStatus: form.minorityStatus,
        minorityTypePublicId: form.minorityStatus ? form.minorityTypePublicId || '' : '',
        managingCommunity: form.managingCommunity,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2,
        pinCode: form.pinCode,
        district: form.district,
        taluk: form.taluk,
        officialEmail: form.officialEmail,
        officialPhone: form.officialPhone,
        principalName: form.principalName,
        website: form.website,
        participatesInCap: form.participatesInCap,
        hasManagementRoute: form.hasManagementRoute,
        hasCommunityRoute: form.hasCommunityRoute,
        internalRemarks: form.internalRemarks,
      });

      if (canChangeStatus && form.status !== college.status) {
        await collegesApi.updateStatus(college.publicId, form.status);
      }
    },
    onSuccess: () => {
      toast.success('College details updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['colleges'] });
      onClose();
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const talukOptions = getTaluksByDistrict(form.district);

  return (
    <Modal
      open={Boolean(college)}
      onClose={onClose}
      title="Edit Affiliated College"
      description={
        college
          ? `Update details and active status for ${college.collegeCode}. Only ACTIVE colleges appear to students during option selection.`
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
          <Input label="College Code" value={college?.collegeCode || ''} disabled />
          <Input
            label="College Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Short Name"
            value={form.shortName}
            onChange={(e) => setForm({ ...form, shortName: e.target.value })}
          />
          {canChangeStatus && (
            <Select
              label="College Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as CollegeStatus })
              }
            >
              <option value="ACTIVE">ACTIVE (Visible for student apply options)</option>
              <option value="INACTIVE">INACTIVE (Hidden from student apply options)</option>
              <option value="DRAFT">DRAFT</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </Select>
          )}
          <Select
            label="College Type"
            value={form.collegeTypePublicId}
            onChange={(e) => setForm({ ...form, collegeTypePublicId: e.target.value })}
            required
          >
            <option value="">Select college type...</option>
            {(collegeTypesQuery.data || [])
              .filter((t) => t.isActive || t.publicId === form.collegeTypePublicId)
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
              .filter((t) => t.isActive || t.publicId === form.managementTypePublicId)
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
            label="Address Line 2"
            value={form.addressLine2}
            onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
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
            {form.taluk && !talukOptions.includes(form.taluk) && (
              <option value={form.taluk}>{form.taluk}</option>
            )}
            {talukOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Input
            label="Principal Name"
            value={form.principalName}
            onChange={(e) => setForm({ ...form, principalName: e.target.value })}
          />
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
          <div className="sm:col-span-2">
            <Input
              label="Website"
              placeholder="https://..."
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="Internal Remarks"
              value={form.internalRemarks}
              onChange={(e) => setForm({ ...form, internalRemarks: e.target.value })}
            />
          </div>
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

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={updateMutation.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
