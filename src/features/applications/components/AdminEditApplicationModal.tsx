import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  applicationsApi,
  type EligibleCollegeCourseOffering,
  type FullApplicationDetail,
} from '../api/applications.api';
import { extractErrorMessage } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { KERALA_DISTRICTS } from '@/constants/kerala-locations';

interface AdminEditApplicationModalProps {
  open: boolean;
  onClose: () => void;
  application?: FullApplicationDetail | null;
}

type EditTab = 'personal' | 'addresses' | 'academic' | 'claims' | 'options';

interface DraftAddress {
  addressType: 'COMMUNICATION' | 'PERMANENT';
  addressLine1: string;
  addressLine2: string;
  locality: string;
  postOffice: string;
  pinCode: string;
  district: string;
  state: string;
  countryCode: string;
}

interface DraftClaim {
  key: string;
  claimType: 'RESERVATION' | 'WEIGHTAGE' | 'SPECIAL_CATEGORY';
  claimCode: string;
  certificateNumber: string;
  issuingAuthority: string;
  issueDate: string;
  validUntil: string;
  status: 'DECLARED' | 'DOCUMENT_UPLOADED' | 'PENDING_REVIEW';
}

const COMMON_CLAIM_CODES: Record<DraftClaim['claimType'], string[]> = {
  RESERVATION: ['GENERAL', 'SEBC', 'EWS', 'SC', 'ST', 'OEC', 'OBC', 'EZHAVA', 'MUSLIM', 'LC_SIUC', 'OBH', 'OBX', 'KUSAVAN', 'DHEEVARA', 'VISWAKARMA'],
  WEIGHTAGE: ['NSS', 'NCC', 'SPC', 'SCOUTS_GUIDES', 'EX_SERVICEMEN'],
  SPECIAL_CATEGORY: ['SPORTS', 'ARTS', 'PWD', 'TEACHER_WARD', 'UNIVERSITY_STAFF_WARD', 'KASHMIRI_MIGRANT'],
};

function makeEmptyAddress(addressType: 'COMMUNICATION' | 'PERMANENT'): DraftAddress {
  return {
    addressType,
    addressLine1: '',
    addressLine2: '',
    locality: '',
    postOffice: '',
    pinCode: '',
    district: 'Kannur',
    state: 'Kerala',
    countryCode: 'IN',
  };
}

export function AdminEditApplicationModal({
  open,
  onClose,
  application,
}: AdminEditApplicationModalProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<EditTab>('personal');

  const [status, setStatus] = React.useState('SUBMITTED');
  const [paymentStatus, setPaymentStatus] = React.useState('PENDING');
  const [editNote, setEditNote] = React.useState('');

  const [personal, setPersonal] = React.useState({
    fullName: '',
    dateOfBirth: '',
    gender: '',
    nationality: '',
    placeOfBirth: '',
    alternateMobile: '',
    guardianName: '',
    guardianMobile: '',
  });

  const [addresses, setAddresses] = React.useState<DraftAddress[]>([]);

  const [academic, setAcademic] = React.useState({
    qualifyingExamName: '',
    registerNumber: '',
    passingYear: new Date().getFullYear(),
    resultStatus: 'PASSED' as 'PASSED' | 'RESULT_AWAITED',
    institutionName: '',
    institutionDistrict: '',
    attemptCount: 1,
    isBettermentExam: false,
  });

  const [marks, setMarks] = React.useState<
    Array<{
      subjectCode: string;
      subjectName: string;
      maximumMarks: number;
      obtainedMarks: string;
    }>
  >([]);

  const [claims, setClaims] = React.useState<DraftClaim[]>([]);
  const [selectedOptions, setSelectedOptions] = React.useState<EligibleCollegeCourseOffering[]>([]);
  const [optionCollegeFilter, setOptionCollegeFilter] = React.useState('');
  const [optionSearch, setOptionSearch] = React.useState('');

  const availableOptionsQuery = useQuery({
    queryKey: ['admin', 'available-college-courses'],
    queryFn: applicationsApi.adminListAvailableCollegeCourses,
    enabled: open,
    staleTime: 60 * 1000,
  });

  React.useEffect(() => {
    if (!open || !application) return;
    setTab('personal');
    setStatus(application.status || 'SUBMITTED');
    setPaymentStatus(application.paymentStatus || 'PENDING');
    setEditNote('');
    setOptionCollegeFilter('');
    setOptionSearch('');

    setPersonal({
      fullName: application.personal?.fullName || '',
      dateOfBirth: application.personal?.dateOfBirth || '',
      gender: application.personal?.gender || '',
      nationality: application.personal?.nationality || '',
      placeOfBirth: application.personal?.placeOfBirth || '',
      alternateMobile: application.personal?.alternateMobile || '',
      guardianName: application.personal?.guardianName || '',
      guardianMobile: application.personal?.guardianMobile || '',
    });

    const comm = application.addresses.find((a) => a.addressType === 'COMMUNICATION');
    const perm = application.addresses.find((a) => a.addressType === 'PERMANENT');
    const initAddresses: DraftAddress[] = [
      comm
        ? {
            addressType: 'COMMUNICATION',
            addressLine1: comm.addressLine1 || '',
            addressLine2: comm.addressLine2 || '',
            locality: comm.locality || '',
            postOffice: comm.postOffice || '',
            pinCode: comm.pinCode || '',
            district: comm.district || '',
            state: comm.state || 'Kerala',
            countryCode: comm.countryCode || 'IN',
          }
        : makeEmptyAddress('COMMUNICATION'),
      perm
        ? {
            addressType: 'PERMANENT',
            addressLine1: perm.addressLine1 || '',
            addressLine2: perm.addressLine2 || '',
            locality: perm.locality || '',
            postOffice: perm.postOffice || '',
            pinCode: perm.pinCode || '',
            district: perm.district || '',
            state: perm.state || 'Kerala',
            countryCode: perm.countryCode || 'IN',
          }
        : makeEmptyAddress('PERMANENT'),
    ];
    setAddresses(initAddresses);

    setAcademic({
      qualifyingExamName: application.academicRecord?.qualifyingExamName || '',
      registerNumber: application.academicRecord?.registerNumber || '',
      passingYear: application.academicRecord?.passingYear || new Date().getFullYear(),
      resultStatus: application.academicRecord?.resultStatus || 'PASSED',
      institutionName: application.academicRecord?.institutionName || '',
      institutionDistrict: application.academicRecord?.institutionDistrict || '',
      attemptCount: application.academicRecord?.attemptCount ?? 1,
      isBettermentExam: Boolean(application.academicRecord?.isBettermentExam),
    });

    setMarks(
      (application.academicRecord?.subjectMarks || []).map((m) => ({
        subjectCode: m.subjectCode,
        subjectName: m.subjectName,
        maximumMarks: m.maximumMarks,
        obtainedMarks: m.obtainedMarks !== null ? String(m.obtainedMarks) : '0',
      })),
    );

    setClaims(
      (application.claims || []).map((c, idx) => ({
        key: c.publicId || `claim-${idx}`,
        claimType: c.claimType,
        claimCode: c.claimCode,
        certificateNumber: c.certificateNumber || '',
        issuingAuthority: c.issuingAuthority || '',
        issueDate: c.issueDate || '',
        validUntil: c.validUntil || '',
        status: (c.status as DraftClaim['status']) || 'DECLARED',
      })),
    );

    setSelectedOptions(
      (application.options || [])
        .filter((o) => o.collegeCoursePublicId && o.college && o.course)
        .map((o) => ({
          collegeCoursePublicId: o.collegeCoursePublicId,
          collegeProgrammeCode: o.collegeProgrammeCode,
          college: o.college!,
          course: o.course!,
        })),
    );
  }, [open, application]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!application) return;
      const validAddresses = addresses.filter(
        (a) => a.addressLine1.trim() && a.pinCode.trim() && a.district.trim(),
      );
      const validClaims = claims
        .filter((c) => c.claimCode.trim())
        .map((c) => ({
          claimType: c.claimType,
          claimCode: c.claimCode.trim().toUpperCase(),
          certificateNumber: c.certificateNumber.trim() || undefined,
          issuingAuthority: c.issuingAuthority.trim() || undefined,
          issueDate: c.issueDate || undefined,
          validUntil: c.validUntil || undefined,
          status: c.status,
        }));

      return applicationsApi.adminUpdateApplication(application.publicId, {
        status,
        paymentStatus,
        editNote: editNote.trim() || undefined,
        personal: application.personal ? personal : undefined,
        addresses: validAddresses,
        academicRecord: application.academicRecord ? academic : undefined,
        subjectMarks:
          marks.length > 0
            ? marks.map((m) => ({
                subjectCode: m.subjectCode,
                obtainedMarks: Number(m.obtainedMarks) || 0,
              }))
            : undefined,
        claims: validClaims,
        options: selectedOptions.map((o) => ({
          collegeCoursePublicId: o.collegeCoursePublicId,
        })),
      });
    },
    onSuccess: () => {
      toast.success('Student application updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'applications'] });
      if (application) {
        queryClient.invalidateQueries({
          queryKey: ['admin', 'application', application.publicId],
        });
        queryClient.invalidateQueries({
          queryKey: ['admin', 'application-history', application.publicId],
        });
      }
      onClose();
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const totalObtained = marks.reduce((sum, m) => sum + (Number(m.obtainedMarks) || 0), 0);
  const totalMax = marks.reduce((sum, m) => sum + m.maximumMarks, 0);
  const pct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : null;

  const availableOfferings = React.useMemo(
    () => availableOptionsQuery.data || [],
    [availableOptionsQuery.data],
  );
  const distinctColleges = React.useMemo(() => {
    const map = new Map<string, { publicId: string; name: string; collegeCode: string }>();
    for (const off of availableOfferings) {
      if (!map.has(off.college.publicId)) {
        map.set(off.college.publicId, {
          publicId: off.college.publicId,
          name: off.college.name,
          collegeCode: off.college.collegeCode,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [availableOfferings]);

  const selectedOptionIds = React.useMemo(
    () => new Set(selectedOptions.map((o) => o.collegeCoursePublicId)),
    [selectedOptions],
  );

  const filteredAvailableOfferings = React.useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    return availableOfferings
      .filter((off) => {
        if (optionCollegeFilter && off.college.publicId !== optionCollegeFilter) return false;
        if (!q) return true;
        return (
          off.college.name.toLowerCase().includes(q) ||
          off.college.collegeCode.toLowerCase().includes(q) ||
          off.course.programmeName.toLowerCase().includes(q) ||
          off.course.programmeCode.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [availableOfferings, optionCollegeFilter, optionSearch]);

  const moveOption = (from: number, to: number) => {
    setSelectedOptions((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  return (
    <Modal
      open={open && Boolean(application)}
      onClose={onClose}
      title={`Edit Application — ${application?.applicationNumber || ''}`}
      description={
        application
          ? `Full admin edit for ${application.personal?.fullName || 'this student'} (Personal, Addresses, Academic Marks, Claims & Options).`
          : undefined
      }
      maxWidthClass="max-w-4xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMutation.mutate();
        }}
        className="space-y-4"
      >
        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
          {[
            { key: 'personal' as const, label: 'Personal & Status' },
            { key: 'addresses' as const, label: 'Addresses' },
            { key: 'academic' as const, label: `Academic & Marks (${marks.length})` },
            { key: 'claims' as const, label: `Claims (${claims.length})` },
            { key: 'options' as const, label: `Applied Options (${selectedOptions.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-slate-100 text-foreground-muted hover:bg-slate-200 hover:text-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Personal & Status */}
        {tab === 'personal' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-slate-50/70 p-3 sm:grid-cols-2">
              <Select
                label="Application Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="DRAFT">DRAFT</option>
                <option value="READY_FOR_SUBMISSION">READY FOR SUBMISSION</option>
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="AWAITING_PAYMENT">AWAITING PAYMENT</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </Select>
              <Select
                label="Payment Status"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
                <option value="PENDING">PENDING</option>
                <option value="PAID">PAID</option>
                <option value="NOT_REQUIRED">NOT REQUIRED</option>
                <option value="FAILED">FAILED</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={personal.fullName}
                onChange={(e) => setPersonal({ ...personal, fullName: e.target.value })}
                required
              />
              <Input
                label="Date of Birth"
                type="date"
                value={personal.dateOfBirth}
                onChange={(e) => setPersonal({ ...personal, dateOfBirth: e.target.value })}
              />
              <Select
                label="Gender"
                value={personal.gender}
                onChange={(e) => setPersonal({ ...personal, gender: e.target.value })}
              >
                <option value="">Select gender...</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="TRANSGENDER">Transgender</option>
                <option value="OTHER">Other</option>
              </Select>
              <Input
                label="Nationality"
                value={personal.nationality}
                onChange={(e) => setPersonal({ ...personal, nationality: e.target.value })}
              />
              <Input
                label="Place of Birth"
                value={personal.placeOfBirth}
                onChange={(e) => setPersonal({ ...personal, placeOfBirth: e.target.value })}
              />
              <Input
                label="Alternate Mobile"
                value={personal.alternateMobile}
                onChange={(e) => setPersonal({ ...personal, alternateMobile: e.target.value })}
              />
              <Input
                label="Guardian Name"
                value={personal.guardianName}
                onChange={(e) => setPersonal({ ...personal, guardianName: e.target.value })}
              />
              <Input
                label="Guardian Mobile"
                value={personal.guardianMobile}
                onChange={(e) => setPersonal({ ...personal, guardianMobile: e.target.value })}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Addresses */}
        {tab === 'addresses' && (
          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
            {addresses.map((addr, idx) => (
              <div
                key={addr.addressType}
                className="rounded-lg border border-border bg-slate-50/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="primary">{addr.addressType} ADDRESS</Badge>
                  {addr.addressType === 'PERMANENT' && addresses[0] && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setAddresses((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? { ...prev[0], addressType: 'PERMANENT' }
                              : a,
                          ),
                        )
                      }
                    >
                      Copy from Communication
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Address Line 1"
                    value={addr.addressLine1}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, addressLine1: e.target.value } : a,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Address Line 2"
                    value={addr.addressLine2}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, addressLine2: e.target.value } : a,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Locality"
                    value={addr.locality}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, locality: e.target.value } : a,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Post Office"
                    value={addr.postOffice}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, postOffice: e.target.value } : a,
                        ),
                      )
                    }
                  />
                  <Select
                    label="District"
                    value={addr.district}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, district: e.target.value } : a,
                        ),
                      )
                    }
                  >
                    <option value="">Select district...</option>
                    {addr.district && !KERALA_DISTRICTS.includes(addr.district as never) && (
                      <option value={addr.district}>{addr.district}</option>
                    )}
                    {KERALA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="PIN Code"
                    value={addr.pinCode}
                    onChange={(e) =>
                      setAddresses((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, pinCode: e.target.value } : a,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Academic & Subject Marks */}
        {tab === 'academic' && (
          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
            {!application?.academicRecord ? (
              <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-foreground-muted">
                No academic record has been created for this application yet.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Qualifying Exam Name"
                    value={academic.qualifyingExamName}
                    onChange={(e) =>
                      setAcademic({ ...academic, qualifyingExamName: e.target.value })
                    }
                  />
                  <Input
                    label="Register Number"
                    value={academic.registerNumber}
                    onChange={(e) =>
                      setAcademic({ ...academic, registerNumber: e.target.value })
                    }
                  />
                  <Input
                    label="Passing Year"
                    type="number"
                    min={1950}
                    max={2100}
                    value={academic.passingYear}
                    onChange={(e) =>
                      setAcademic({ ...academic, passingYear: Number(e.target.value) })
                    }
                  />
                  <Select
                    label="Result Status"
                    value={academic.resultStatus}
                    onChange={(e) =>
                      setAcademic({
                        ...academic,
                        resultStatus: e.target.value as 'PASSED' | 'RESULT_AWAITED',
                      })
                    }
                  >
                    <option value="PASSED">PASSED</option>
                    <option value="RESULT_AWAITED">RESULT AWAITED</option>
                  </Select>
                  <Input
                    label="Institution Name"
                    value={academic.institutionName}
                    onChange={(e) =>
                      setAcademic({ ...academic, institutionName: e.target.value })
                    }
                  />
                  <Input
                    label="Institution District"
                    value={academic.institutionDistrict}
                    onChange={(e) =>
                      setAcademic({ ...academic, institutionDistrict: e.target.value })
                    }
                  />
                  <Input
                    label="Attempt Count"
                    type="number"
                    min={1}
                    max={20}
                    value={academic.attemptCount}
                    onChange={(e) =>
                      setAcademic({ ...academic, attemptCount: Number(e.target.value) })
                    }
                  />
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={academic.isBettermentExam}
                        onChange={(e) =>
                          setAcademic({ ...academic, isBettermentExam: e.target.checked })
                        }
                      />
                      Betterment / Improvement Exam
                    </label>
                  </div>
                </div>

                {marks.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Subject Marks</span>
                      {totalMax > 0 && (
                        <Badge variant="accent">
                          Total: {totalObtained} / {totalMax} ({pct}%)
                        </Badge>
                      )}
                    </div>

                    <div className="rounded-md border border-border">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-slate-50 text-[11px] uppercase text-foreground-muted">
                          <tr>
                            <th className="px-3 py-2">Subject</th>
                            <th className="px-3 py-2">Code</th>
                            <th className="px-3 py-2 text-right">Max</th>
                            <th className="w-28 px-3 py-2 text-right">Obtained</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {marks.map((m, idx) => (
                            <tr key={m.subjectCode}>
                              <td className="px-3 py-2 font-medium text-foreground">
                                {m.subjectName}
                              </td>
                              <td className="px-3 py-2 font-mono text-foreground-muted">
                                {m.subjectCode}
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-foreground-muted">
                                {m.maximumMarks}
                              </td>
                              <td className="px-3 py-1.5 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={m.maximumMarks}
                                  step="0.01"
                                  value={m.obtainedMarks}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setMarks((prev) =>
                                      prev.map((row, i) =>
                                        i === idx ? { ...row, obtainedMarks: val } : row,
                                      ),
                                    );
                                  }}
                                  className="h-8 w-24 rounded border border-border bg-surface px-2 text-right font-mono text-xs focus:border-primary focus:outline-none"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 4: Reservation, Weightage & Special Claims */}
        {tab === 'claims' && (
          <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-foreground-muted">
                Add, edit, or remove Reservation, Weightage (NSS/NCC/Ex-Servicemen), and Special
                Category claims.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setClaims((prev) => [
                    ...prev,
                    {
                      key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      claimType: 'RESERVATION',
                      claimCode: '',
                      certificateNumber: '',
                      issuingAuthority: '',
                      issueDate: '',
                      validUntil: '',
                      status: 'DECLARED',
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Claim
              </Button>
            </div>

            {claims.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-slate-50 p-4 text-center text-xs text-foreground-muted">
                No claims added. Click <strong>Add Claim</strong> to add a reservation, weightage,
                or special category claim.
              </p>
            ) : (
              claims.map((claim, idx) => {
                const suggestions = COMMON_CLAIM_CODES[claim.claimType];
                return (
                  <div
                    key={claim.key}
                    className="rounded-lg border border-border bg-slate-50/70 p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">Claim #{idx + 1}</Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-status-danger"
                        onClick={() =>
                          setClaims((prev) => prev.filter((c) => c.key !== claim.key))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Select
                        label="Claim Type"
                        value={claim.claimType}
                        onChange={(e) =>
                          setClaims((prev) =>
                            prev.map((c) =>
                              c.key === claim.key
                                ? {
                                    ...c,
                                    claimType: e.target.value as DraftClaim['claimType'],
                                  }
                                : c,
                            ),
                          )
                        }
                      >
                        <option value="RESERVATION">RESERVATION</option>
                        <option value="WEIGHTAGE">WEIGHTAGE</option>
                        <option value="SPECIAL_CATEGORY">SPECIAL CATEGORY</option>
                      </Select>

                      <div>
                        <Input
                          label="Claim Code"
                          list={`claim-codes-${claim.key}`}
                          placeholder="e.g., SEBC, SC, NSS, NCC"
                          value={claim.claimCode}
                          onChange={(e) =>
                            setClaims((prev) =>
                              prev.map((c) =>
                                c.key === claim.key
                                  ? { ...c, claimCode: e.target.value.toUpperCase() }
                                  : c,
                              ),
                            )
                          }
                          required
                        />
                        <datalist id={`claim-codes-${claim.key}`}>
                          {suggestions.map((code) => (
                            <option key={code} value={code} />
                          ))}
                        </datalist>
                      </div>

                      <Select
                        label="Verification Status"
                        value={claim.status}
                        onChange={(e) =>
                          setClaims((prev) =>
                            prev.map((c) =>
                              c.key === claim.key
                                ? {
                                    ...c,
                                    status: e.target.value as DraftClaim['status'],
                                  }
                                : c,
                            ),
                          )
                        }
                      >
                        <option value="DECLARED">DECLARED</option>
                        <option value="DOCUMENT_UPLOADED">DOCUMENT UPLOADED</option>
                        <option value="PENDING_REVIEW">PENDING REVIEW</option>
                      </Select>

                      <Input
                        label="Certificate Number"
                        value={claim.certificateNumber}
                        onChange={(e) =>
                          setClaims((prev) =>
                            prev.map((c) =>
                              c.key === claim.key
                                ? { ...c, certificateNumber: e.target.value }
                                : c,
                            ),
                          )
                        }
                      />

                      <Input
                        label="Issuing Authority"
                        value={claim.issuingAuthority}
                        onChange={(e) =>
                          setClaims((prev) =>
                            prev.map((c) =>
                              c.key === claim.key
                                ? { ...c, issuingAuthority: e.target.value }
                                : c,
                            ),
                          )
                        }
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="Issue Date"
                          type="date"
                          value={claim.issueDate}
                          onChange={(e) =>
                            setClaims((prev) =>
                              prev.map((c) =>
                                c.key === claim.key ? { ...c, issueDate: e.target.value } : c,
                              ),
                            )
                          }
                        />
                        <Input
                          label="Valid Until"
                          type="date"
                          value={claim.validUntil}
                          onChange={(e) =>
                            setClaims((prev) =>
                              prev.map((c) =>
                                c.key === claim.key ? { ...c, validUntil: e.target.value } : c,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 5: Applied College & Course Options */}
        {tab === 'options' && (
          <div className="grid max-h-[55vh] grid-cols-1 gap-4 overflow-y-auto pr-1 lg:grid-cols-12">
            {/* Left: Current Selected Options (Priority Order) */}
            <div className="space-y-2.5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Selected Options ({selectedOptions.length})
                </h4>
                <span className="text-[11px] text-foreground-muted">Priority Order</span>
              </div>

              {selectedOptions.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-slate-50 p-4 text-center text-xs text-foreground-muted">
                  No options selected. Add college-course options from the right panel.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedOptions.map((opt, idx) => (
                    <div
                      key={opt.collegeCoursePublicId}
                      className="flex items-center justify-between gap-2 rounded-md border border-border bg-white p-2.5 text-xs"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] font-bold text-primary">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">
                            {opt.course.programmeName}
                          </p>
                          <p className="text-[11px] text-foreground-muted truncate">
                            {opt.college.name} ({opt.college.collegeCode})
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === 0}
                          onClick={() => moveOption(idx, idx - 1)}
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === selectedOptions.length - 1}
                          onClick={() => moveOption(idx, idx + 1)}
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-status-danger"
                          onClick={() =>
                            setSelectedOptions((prev) =>
                              prev.filter(
                                (o) => o.collegeCoursePublicId !== opt.collegeCoursePublicId,
                              ),
                            )
                          }
                          title="Remove option"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Add College-Course Option Picker */}
            <div className="space-y-2.5 rounded-lg border border-border bg-slate-50/70 p-3 lg:col-span-6">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">
                Add College-Course Option
              </h4>

              <Select
                label="Filter by College"
                value={optionCollegeFilter}
                onChange={(e) => setOptionCollegeFilter(e.target.value)}
              >
                <option value="">All Active Colleges ({distinctColleges.length})</option>
                {distinctColleges.map((c) => (
                  <option key={c.publicId} value={c.publicId}>
                    {c.name} ({c.collegeCode})
                  </option>
                ))}
              </Select>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="search"
                  value={optionSearch}
                  onChange={(e) => setOptionSearch(e.target.value)}
                  placeholder="Search college or programme..."
                  className="h-8 w-full rounded-md border border-border bg-surface pl-8 pr-3 text-xs focus:border-primary focus:outline-none"
                />
              </div>

              <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                {availableOptionsQuery.isLoading ? (
                  <p className="text-xs text-foreground-muted">Loading options...</p>
                ) : filteredAvailableOfferings.length === 0 ? (
                  <p className="text-xs text-foreground-muted">
                    No matching active college-course options found.
                  </p>
                ) : (
                  filteredAvailableOfferings.map((off) => {
                    const alreadyAdded = selectedOptionIds.has(off.collegeCoursePublicId);
                    return (
                      <div
                        key={off.collegeCoursePublicId}
                        className="flex items-center justify-between gap-2 rounded border border-border bg-white px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {off.course.programmeName}
                          </p>
                          <p className="text-[11px] text-foreground-muted truncate">
                            {off.college.name} · {off.course.programmeCode}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={alreadyAdded ? 'outline' : 'primary'}
                          disabled={alreadyAdded}
                          onClick={() => setSelectedOptions((prev) => [...prev, off])}
                        >
                          {alreadyAdded ? 'Added' : 'Add'}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Audit Edit Note */}
        <Input
          label="Admin Edit Reason / Note (optional)"
          placeholder="e.g., Updated reservation claim or adjusted college options per student request"
          value={editNote}
          onChange={(e) => setEditNote(e.target.value)}
        />

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={updateMutation.isPending}>
            <Save className="h-4 w-4" />
            Save All Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
