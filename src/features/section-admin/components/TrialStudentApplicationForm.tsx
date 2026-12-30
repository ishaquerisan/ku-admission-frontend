import * as React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FlaskConical,
  ListOrdered,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { level3Api } from '@/features/education-boards/api/level3.api';
import {
  applicationsApi,
  type EligibleCollegeCourseOffering,
} from '@/features/applications/api/applications.api';
import { sectionAdminApi } from '../api/section-admin.api';
import {
  INDIA_STATES,
  getDistrictsByState,
  getTaluksByDistrict,
} from '@/constants/kerala-locations';
import { extractErrorMessage } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const STEPS = [
  { key: 'personal', label: '1. Personal' },
  { key: 'address', label: '2. Address' },
  { key: 'qualifying_exam', label: '3. Qualifying Exam' },
  { key: 'subject_marks', label: '4. Marks' },
  { key: 'claims', label: '5. Claims' },
  { key: 'documents', label: '6. Documents' },
  { key: 'options', label: '7. Option Selection' },
  { key: 'review', label: '8. Review & Submit' },
  { key: 'payment', label: '9. Fee Payment' },
] as const;

const WEIGHTAGE_CLAIM_OPTIONS = [
  { type: 'WEIGHTAGE' as const, code: 'NCC', label: 'NCC Certificate' },
  { type: 'WEIGHTAGE' as const, code: 'NSS', label: 'NSS Certificate' },
  { type: 'WEIGHTAGE' as const, code: 'SCOUTS_GUIDES', label: 'Scouts & Guides' },
  { type: 'WEIGHTAGE' as const, code: 'SPC', label: 'Student Police Cadet (SPC)' },
  { type: 'WEIGHTAGE' as const, code: 'EX_SERVICEMEN', label: 'Ex-Servicemen / Dependant' },
  { type: 'WEIGHTAGE' as const, code: 'SPORTS', label: 'Sports Achievement' },
  { type: 'WEIGHTAGE' as const, code: 'ARTS', label: 'Arts / Cultural Achievement' },
  { type: 'SPECIAL_CATEGORY' as const, code: 'PWD', label: 'Persons with Disabilities (PWD)' },
];

interface AddressState {
  addressLine1: string;
  addressLine2: string;
  locality: string;
  postOffice: string;
  pinCode: string;
  district: string;
  state: string;
}

const DEFAULT_ADDRESS: AddressState = {
  addressLine1: '',
  addressLine2: '',
  locality: '',
  postOffice: '',
  pinCode: '',
  district: 'Kannur',
  state: 'Kerala',
};

interface TrialStudentApplicationFormProps {
  onSubmitted?: () => void;
}

export function TrialStudentApplicationForm({
  onSubmitted,
}: TrialStudentApplicationFormProps) {
  const [stepIndex, setStepIndex] = React.useState(0);

  // Step 1: Personal
  const [personal, setPersonal] = React.useState({
    fullName: '',
    dateOfBirth: '2008-05-15',
    gender: 'FEMALE',
    nationality: 'Indian',
    placeOfBirth: 'Kannur',
    guardianName: '',
    guardianMobile: '',
    alternateMobile: '',
  });

  // Step 2: Address
  const [permanentAddress, setPermanentAddress] = React.useState<AddressState>({
    ...DEFAULT_ADDRESS,
  });
  const [sameAsPermanent, setSameAsPermanent] = React.useState(true);
  const [commAddress, setCommAddress] = React.useState<AddressState>({
    ...DEFAULT_ADDRESS,
  });

  // Step 3: Qualifying Exam
  const [selectedBoardId, setSelectedBoardId] = React.useState('');
  const [selectedStreamId, setSelectedStreamId] = React.useState('');
  const [examDetails, setExamDetails] = React.useState({
    registerNumber: '',
    passingYear: '2026',
    institutionName: '',
    institutionDistrict: 'Kannur',
    resultStatus: 'PASSED',
    attemptCount: '1',
    isBettermentExam: false,
  });

  // Step 4: Subject Marks (keyed by boardSubjectCode)
  const [marksByCode, setMarksByCode] = React.useState<Record<string, string>>({});

  // Step 5: Claims
  const [selectedCategoryCode, setSelectedCategoryCode] = React.useState('GENERAL');
  const [selectedSubcategoryCode, setSelectedSubcategoryCode] = React.useState('');
  const [selectedWeightages, setSelectedWeightages] = React.useState<string[]>([]);

  // Step 6: Simulated Documents checklist
  const [checkedDocs, setCheckedDocs] = React.useState<Record<string, boolean>>({
    PHOTO: true,
    SIGNATURE: true,
    MARKLIST: true,
    RESERVATION_CERT: false,
  });

  // Step 7: Option Selection
  const [optionSearch, setOptionSearch] = React.useState('');
  const [selectedOptions, setSelectedOptions] = React.useState<
    EligibleCollegeCourseOffering[]
  >([]);

  // Step 8: Declaration & Result
  const [declarationAccepted, setDeclarationAccepted] = React.useState(false);
  const [submittedTrialCode, setSubmittedTrialCode] = React.useState<string | null>(null);

  // Live config queries (exact same sources as Student Application Wizard)
  const boardsQuery = useQuery({
    queryKey: ['trial-sandbox', 'public-boards'],
    queryFn: level3Api.getPublicBoards,
    staleTime: 5 * 60 * 1000,
  });

  const streamsQuery = useQuery({
    queryKey: ['trial-sandbox', 'public-streams', selectedBoardId],
    queryFn: () => level3Api.getPublicStreamsByBoard(selectedBoardId),
    enabled: Boolean(selectedBoardId),
  });

  const subjectsQuery = useQuery({
    queryKey: ['trial-sandbox', 'public-subjects', selectedStreamId],
    queryFn: () => level3Api.getPublicSubjects(selectedStreamId),
    enabled: Boolean(selectedStreamId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['trial-sandbox', 'reservation-categories'],
    queryFn: applicationsApi.listReservationCategories,
    staleTime: 5 * 60 * 1000,
  });

  const offeringsQuery = useQuery({
    queryKey: ['trial-sandbox', 'available-college-courses'],
    queryFn: applicationsApi.adminListAvailableCollegeCourses,
    staleTime: 2 * 60 * 1000,
  });

  const selectedBoard = (boardsQuery.data ?? []).find(
    (b) => b.publicId === selectedBoardId,
  );
  const selectedStream = (streamsQuery.data ?? []).find(
    (s) => s.publicId === selectedStreamId,
  );
  const subjects = React.useMemo(
    () => subjectsQuery.data ?? [],
    [subjectsQuery.data],
  );
  const categories = categoriesQuery.data ?? [];
  const selectedCategoryObj = categories.find(
    (c) => c.code === selectedCategoryCode,
  );

  // Compute marks totals
  const marksSummary = React.useMemo(() => {
    let obtained = 0;
    let maximum = 0;
    let enteredCount = 0;
    for (const sub of subjects) {
      const raw = marksByCode[sub.boardSubjectCode];
      if (raw !== undefined && raw !== '') {
        const val = Number(raw);
        if (!Number.isNaN(val)) {
          obtained += val;
          maximum += sub.totalMaxMarks;
          enteredCount += 1;
        }
      }
    }
    const pct = maximum > 0 ? ((obtained / maximum) * 100).toFixed(2) : '0.00';
    return { obtained, maximum, enteredCount, pct };
  }, [subjects, marksByCode]);

  const filteredOfferings = React.useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    const chosenIds = new Set(selectedOptions.map((o) => o.collegeCoursePublicId));
    return (offeringsQuery.data ?? [])
      .filter((o) => !chosenIds.has(o.collegeCoursePublicId))
      .filter((o) => {
        if (!q) return true;
        return (
          o.college.name.toLowerCase().includes(q) ||
          o.college.collegeCode.toLowerCase().includes(q) ||
          o.course.programmeName.toLowerCase().includes(q) ||
          o.course.programmeCode.toLowerCase().includes(q) ||
          o.college.district.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [offeringsQuery.data, optionSearch, selectedOptions]);

  const fillSampleData = () => {
    const firstBoard = boardsQuery.data?.[0];
    setPersonal({
      fullName: 'Ananya K (Trial Candidate)',
      dateOfBirth: '2008-05-15',
      gender: 'FEMALE',
      nationality: 'Indian',
      placeOfBirth: 'Kannur',
      guardianName: 'Rajesh K',
      guardianMobile: '9876543210',
      alternateMobile: '9847001122',
    });
    setPermanentAddress({
      addressLine1: 'Sree Nilayam, Near Civil Station',
      addressLine2: 'Thavakkara',
      locality: 'Kannur',
      postOffice: 'Kannur',
      pinCode: '670002',
      district: 'Kannur',
      state: 'Kerala',
    });
    if (firstBoard && !selectedBoardId) {
      setSelectedBoardId(firstBoard.publicId);
    }
    setExamDetails({
      registerNumber: 'TRIAL-2026-9001',
      passingYear: '2026',
      institutionName: 'GHSS Kannur',
      institutionDistrict: 'Kannur',
      resultStatus: 'PASSED',
      attemptCount: '1',
      isBettermentExam: false,
    });
    toast.success('Sample student details filled for sandbox verification.');
  };

  const resetAll = () => {
    setStepIndex(0);
    setPersonal({
      fullName: '',
      dateOfBirth: '2008-05-15',
      gender: 'FEMALE',
      nationality: 'Indian',
      placeOfBirth: 'Kannur',
      guardianName: '',
      guardianMobile: '',
      alternateMobile: '',
    });
    setPermanentAddress({ ...DEFAULT_ADDRESS });
    setCommAddress({ ...DEFAULT_ADDRESS });
    setSameAsPermanent(true);
    setSelectedBoardId('');
    setSelectedStreamId('');
    setMarksByCode({});
    setSelectedCategoryCode('GENERAL');
    setSelectedSubcategoryCode('');
    setSelectedWeightages([]);
    setSelectedOptions([]);
    setDeclarationAccepted(false);
    setSubmittedTrialCode(null);
  };

  const moveOption = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedOptions.length) return;
    setSelectedOptions((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const submitTrialMutation = useMutation({
    mutationFn: () =>
      sectionAdminApi.createTrial({
        candidateName: personal.fullName.trim() || 'Trial Candidate (Sandbox)',
        samplePayload: {
          mode: 'FULL_STUDENT_APPLICATION_TRIAL',
          personal,
          permanentAddress,
          communicationAddress: sameAsPermanent ? permanentAddress : commAddress,
          qualifyingExam: {
            boardCode: selectedBoard?.boardCode ?? null,
            boardName: selectedBoard?.boardName ?? null,
            streamCode: selectedStream?.streamCode ?? null,
            streamName: selectedStream?.streamName ?? null,
            ...examDetails,
          },
          marks: {
            enteredSubjectsCount: marksSummary.enteredCount,
            totalObtained: marksSummary.obtained,
            totalMaximum: marksSummary.maximum,
            percentage: marksSummary.pct,
            subjectMarks: marksByCode,
          },
          claims: {
            categoryCode: selectedCategoryCode,
            subcategoryCode: selectedSubcategoryCode || null,
            weightages: selectedWeightages,
          },
          documentsChecked: checkedDocs,
          options: selectedOptions.map((o, i) => ({
            priority: i + 1,
            collegeCode: o.college.collegeCode,
            collegeName: o.college.name,
            courseCode: o.course.programmeCode,
            courseName: o.course.programmeName,
          })),
        },
      }),
    onSuccess: (created) => {
      setSubmittedTrialCode(created.trialCode);
      setStepIndex(8); // Move to Step 9 Fee Payment Preview
      toast.success(
        `Trial application ${created.trialCode} recorded in isolated sandbox (live data untouched).`,
      );
      onSubmitted?.();
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const renderAddressFields = (
    addr: AddressState,
    setAddr: React.Dispatch<React.SetStateAction<AddressState>>,
  ) => {
    const districts = getDistrictsByState(addr.state);
    const taluks =
      addr.state.trim().toLowerCase() === 'kerala'
        ? getTaluksByDistrict(addr.district)
        : [];
    return (
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          label="Address Line 1"
          value={addr.addressLine1}
          onChange={(e) => setAddr((a) => ({ ...a, addressLine1: e.target.value }))}
        />
        <Input
          label="Address Line 2"
          value={addr.addressLine2}
          onChange={(e) => setAddr((a) => ({ ...a, addressLine2: e.target.value }))}
        />
        <Select
          label="State"
          value={addr.state}
          onChange={(e) => {
            const nextState = e.target.value;
            const nextDistricts = getDistrictsByState(nextState);
            setAddr((a) => ({
              ...a,
              state: nextState,
              district: nextDistricts[0] ?? '',
              locality: '',
            }));
          }}
        >
          {INDIA_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </Select>
        <Select
          label="District"
          value={addr.district}
          onChange={(e) =>
            setAddr((a) => ({ ...a, district: e.target.value, locality: '' }))
          }
        >
          <option value="">Select District</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        {taluks.length > 0 ? (
          <Select
            label="Taluk / Locality"
            value={addr.locality}
            onChange={(e) => setAddr((a) => ({ ...a, locality: e.target.value }))}
          >
            <option value="">Select Taluk</option>
            {taluks.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            label="Taluk / Locality"
            value={addr.locality}
            onChange={(e) => setAddr((a) => ({ ...a, locality: e.target.value }))}
          />
        )}
        <Input
          label="Post Office"
          value={addr.postOffice}
          onChange={(e) => setAddr((a) => ({ ...a, postOffice: e.target.value }))}
        />
        <Input
          label="PIN Code"
          value={addr.pinCode}
          onChange={(e) => setAddr((a) => ({ ...a, pinCode: e.target.value }))}
        />
      </div>
    );
  };

  // Live verification checks for Step 8 Review
  const verificationChecks = [
    {
      label: 'Personal details entered',
      ok: Boolean(personal.fullName.trim() && personal.dateOfBirth),
    },
    {
      label: 'Address & PIN configured',
      ok: Boolean(permanentAddress.addressLine1.trim() && permanentAddress.district),
    },
    {
      label: 'Education Board & Academic Stream loaded from live config',
      ok: Boolean(selectedBoard && selectedStream),
    },
    {
      label: 'Subject marks entered & total computed',
      ok: marksSummary.enteredCount > 0,
    },
    {
      label: 'Reservation category selected',
      ok: Boolean(selectedCategoryCode),
    },
    {
      label: 'Active College-Course options selected',
      ok: selectedOptions.length > 0,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Sandbox Mode Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-amber-950">
                Student Application Form — Live Sandbox Preview
              </p>
              <Badge variant="warning">TRIAL / SANDBOX ONLY</Badge>
            </div>
            <p className="text-xs text-amber-800">
              Test the exact 9-step student application form using live Boards, Streams, Subjects,
              Reservation Categories, and Active College-Course Offerings. Nothing here affects live
              applications, rank lists, or allotments.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={fillSampleData}>
            <Sparkles className="h-3.5 w-3.5" />
            Fill Sample Data
          </Button>
          <Button size="sm" variant="secondary" onClick={resetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* 9-Step Wizard Navigation (Same as Student Portal) */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-wrap gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStepIndex(idx)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  idx === stepIndex
                    ? 'bg-primary text-white shadow-xs'
                    : idx < stepIndex
                      ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Step Form Body */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{STEPS[stepIndex].label}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* STEP 1: PERSONAL */}
          {stepIndex === 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name (as per SSLC / +2 Certificate) *"
                placeholder="Enter student full name"
                value={personal.fullName}
                onChange={(e) => setPersonal((p) => ({ ...p, fullName: e.target.value }))}
              />
              <Input
                label="Date of Birth *"
                type="date"
                value={personal.dateOfBirth}
                onChange={(e) => setPersonal((p) => ({ ...p, dateOfBirth: e.target.value }))}
              />
              <Select
                label="Gender *"
                value={personal.gender}
                onChange={(e) => setPersonal((p) => ({ ...p, gender: e.target.value }))}
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="TRANSGENDER">Transgender</option>
              </Select>
              <Input
                label="Nationality"
                value={personal.nationality}
                onChange={(e) => setPersonal((p) => ({ ...p, nationality: e.target.value }))}
              />
              <Input
                label="Place of Birth"
                value={personal.placeOfBirth}
                onChange={(e) => setPersonal((p) => ({ ...p, placeOfBirth: e.target.value }))}
              />
              <Input
                label="Parent / Guardian Name"
                value={personal.guardianName}
                onChange={(e) => setPersonal((p) => ({ ...p, guardianName: e.target.value }))}
              />
              <Input
                label="Guardian Mobile"
                value={personal.guardianMobile}
                onChange={(e) => setPersonal((p) => ({ ...p, guardianMobile: e.target.value }))}
              />
              <Input
                label="Alternate Mobile"
                value={personal.alternateMobile}
                onChange={(e) => setPersonal((p) => ({ ...p, alternateMobile: e.target.value }))}
              />
            </div>
          )}

          {/* STEP 2: ADDRESS */}
          {stepIndex === 1 && (
            <div className="space-y-5">
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Permanent Address
                </h3>
                {renderAddressFields(permanentAddress, setPermanentAddress)}
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={sameAsPermanent}
                  onChange={(e) => setSameAsPermanent(e.target.checked)}
                />
                Communication Address is same as Permanent Address
              </label>
              {!sameAsPermanent && (
                <div>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Communication Address
                  </h3>
                  {renderAddressFields(commAddress, setCommAddress)}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: QUALIFYING EXAM */}
          {stepIndex === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label={`Education Board * (${boardsQuery.data?.length ?? 0} active)`}
                  value={selectedBoardId}
                  onChange={(e) => {
                    setSelectedBoardId(e.target.value);
                    setSelectedStreamId('');
                    setMarksByCode({});
                  }}
                >
                  <option value="">Select Education Board</option>
                  {(boardsQuery.data ?? []).map((b) => (
                    <option key={b.publicId} value={b.publicId}>
                      {b.boardCode} — {b.boardName}
                    </option>
                  ))}
                </Select>
                <Select
                  label={`Academic Stream * (${streamsQuery.data?.length ?? 0} mapped)`}
                  value={selectedStreamId}
                  disabled={!selectedBoardId}
                  onChange={(e) => {
                    setSelectedStreamId(e.target.value);
                    setMarksByCode({});
                  }}
                >
                  <option value="">
                    {selectedBoardId ? 'Select Stream' : 'Select Education Board first'}
                  </option>
                  {(streamsQuery.data ?? []).map((s) => (
                    <option key={s.publicId} value={s.publicId}>
                      {s.streamCode} — {s.streamName}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Register Number *"
                  value={examDetails.registerNumber}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, registerNumber: e.target.value }))
                  }
                />
                <Input
                  label="Year of Passing *"
                  type="number"
                  value={examDetails.passingYear}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, passingYear: e.target.value }))
                  }
                />
                <Input
                  label="School / Institution Name"
                  value={examDetails.institutionName}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, institutionName: e.target.value }))
                  }
                />
                <Input
                  label="Institution District"
                  value={examDetails.institutionDistrict}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, institutionDistrict: e.target.value }))
                  }
                />
                <Select
                  label="Result Status"
                  value={examDetails.resultStatus}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, resultStatus: e.target.value }))
                  }
                >
                  <option value="PASSED">Passed</option>
                  <option value="RESULT_AWAITED">Result Awaited</option>
                </Select>
                <Input
                  label="Number of Attempts"
                  type="number"
                  min={1}
                  value={examDetails.attemptCount}
                  onChange={(e) =>
                    setExamDetails((d) => ({ ...d, attemptCount: e.target.value }))
                  }
                />
              </div>
              {selectedBoardId && (streamsQuery.data ?? []).length === 0 && !streamsQuery.isLoading && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  No active Board-Stream mappings found for this board! Check Education Boards &amp; Board-Stream Subjects configuration.
                </div>
              )}
            </div>
          )}

          {/* STEP 4: SUBJECT MARKS */}
          {stepIndex === 3 && (
            <div className="space-y-4">
              {!selectedStreamId ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  Select an <strong>Education Board</strong> and <strong>Academic Stream</strong> in Step 3 to load the configured subjects and verify mark entry.
                </div>
              ) : subjects.length === 0 ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  No subjects are configured for this Board + Stream combination! Check <strong>Board-Stream Subjects</strong>.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs">
                    <span>
                      Loaded <strong>{subjects.length}</strong> live subjects for{' '}
                      <strong>{selectedBoard?.boardCode} / {selectedStream?.streamName}</strong>
                    </span>
                    <div className="flex items-center gap-3">
                      <span>
                        Total: <strong>{marksSummary.obtained}</strong> / {marksSummary.maximum}
                      </span>
                      <Badge variant="accent">{marksSummary.pct}%</Badge>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2 text-right">Max Marks</th>
                          <th className="px-3 py-2 text-right">Obtained Marks (Test)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {subjects.map((sub) => (
                          <tr key={sub.publicId}>
                            <td className="px-3 py-2">
                              <p className="font-semibold text-slate-900">{sub.boardSubjectName}</p>
                              <p className="font-mono text-[10px] text-slate-500">
                                {sub.boardSubjectCode}
                              </p>
                            </td>
                            <td className="px-3 py-2">
                              <Badge variant={sub.isCompulsory ? 'primary' : 'default'}>
                                {sub.isCompulsory ? 'Compulsory' : 'Optional'}
                              </Badge>
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums">
                              {sub.totalMaxMarks}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <input
                                type="number"
                                min={0}
                                max={sub.totalMaxMarks}
                                placeholder={`0 - ${sub.totalMaxMarks}`}
                                value={marksByCode[sub.boardSubjectCode] ?? ''}
                                onChange={(e) =>
                                  setMarksByCode((prev) => ({
                                    ...prev,
                                    [sub.boardSubjectCode]: e.target.value,
                                  }))
                                }
                                className="h-8 w-28 rounded-lg border border-slate-200 px-2 text-right text-xs tabular-nums focus:border-accent focus:outline-none"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* STEP 5: CLAIMS */}
          {stepIndex === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Reservation Category"
                  value={selectedCategoryCode}
                  onChange={(e) => {
                    setSelectedCategoryCode(e.target.value);
                    setSelectedSubcategoryCode('');
                  }}
                >
                  <option value="GENERAL">General / Open Merit</option>
                  {categories.map((c) => (
                    <option key={c.publicId} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
                {selectedCategoryObj && selectedCategoryObj.subcategories.length > 0 && (
                  <Select
                    label="Reservation Sub-Category"
                    value={selectedSubcategoryCode}
                    onChange={(e) => setSelectedSubcategoryCode(e.target.value)}
                  >
                    <option value="">Select Sub-Category</option>
                    {selectedCategoryObj.subcategories.map((sub) => (
                      <option key={sub.publicId} value={sub.code}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </Select>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Weightage &amp; Special Category Claims
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {WEIGHTAGE_CLAIM_OPTIONS.map((w) => {
                    const checked = selectedWeightages.includes(w.code);
                    return (
                      <label
                        key={w.code}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs font-medium ${
                          checked
                            ? 'border-teal-400 bg-teal-50/60 text-teal-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedWeightages((prev) =>
                              prev.includes(w.code)
                                ? prev.filter((x) => x !== w.code)
                                : [...prev, w.code],
                            )
                          }
                        />
                        <span>{w.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: DOCUMENTS (SANDBOX CHECKLIST) */}
          {stepIndex === 5 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Simulated document checklist for sandbox verification (no real files are uploaded to live storage).
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  { key: 'PHOTO', label: 'Passport Size Photograph (JPEG/PNG)' },
                  { key: 'SIGNATURE', label: 'Applicant Signature (JPEG/PNG)' },
                  { key: 'MARKLIST', label: 'Qualifying Examination (+2) Marklist' },
                  { key: 'RESERVATION_CERT', label: 'Community / Caste / Income / EWS Certificate' },
                ].map((doc) => (
                  <label
                    key={doc.key}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <FileCheck2 className="h-4 w-4 text-accent" />
                      {doc.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(checkedDocs[doc.key])}
                      onChange={(e) =>
                        setCheckedDocs((prev) => ({ ...prev, [doc.key]: e.target.checked }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STEP 7: OPTION SELECTION */}
          {stepIndex === 6 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Active College-Course Offerings ({offeringsQuery.data?.length ?? 0})
                  </p>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={optionSearch}
                    onChange={(e) => setOptionSearch(e.target.value)}
                    placeholder="Search active college or course..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {filteredOfferings.map((o) => (
                    <div
                      key={o.collegeCoursePublicId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {o.course.programmeCode} — {o.course.programmeName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {o.college.collegeCode} · {o.college.name} ({o.college.district})
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedOptions((prev) => [...prev, o])}
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <ListOrdered className="h-4 w-4 text-accent" />
                  Selected Options ({selectedOptions.length})
                </p>
                {selectedOptions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                    Add college-course options from the left to test option priority ordering.
                  </div>
                ) : (
                  <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                    {selectedOptions.map((o, idx) => (
                      <div
                        key={o.collegeCoursePublicId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/40 p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {o.course.programmeName}
                          </span>
                          <p className="truncate pl-6 text-[11px] text-slate-600">
                            {o.college.name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveOption(idx, -1)}
                            className="rounded p-1 hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedOptions.length - 1}
                            onClick={() => moveOption(idx, 1)}
                            className="rounded p-1 hover:bg-slate-200 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedOptions((prev) =>
                                prev.filter((x) => x.collegeCoursePublicId !== o.collegeCoursePublicId),
                              )
                            }
                            className="rounded p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 8: REVIEW & SUBMIT */}
          {stepIndex === 7 && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="mb-2.5 font-bold uppercase tracking-wider text-slate-700">
                  Configuration &amp; Form Verification Checklist
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {verificationChecks.map((chk) => (
                    <div key={chk.label} className="flex items-center gap-2">
                      {chk.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                      )}
                      <span className={chk.ok ? 'text-slate-800' : 'text-amber-800'}>
                        {chk.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-slate-900">Applicant Summary</p>
                  <p>Name: <strong>{personal.fullName || '—'}</strong></p>
                  <p>DOB / Gender: {personal.dateOfBirth} · {personal.gender}</p>
                  <p>District: {permanentAddress.district}, {permanentAddress.state}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-slate-900">Academic &amp; Claims Summary</p>
                  <p>Board / Stream: {selectedBoard?.boardCode ?? '—'} / {selectedStream?.streamName ?? '—'}</p>
                  <p>Marks: {marksSummary.obtained} / {marksSummary.maximum} ({marksSummary.pct}%)</p>
                  <p>Category: {selectedCategoryCode}{selectedSubcategoryCode ? ` (${selectedSubcategoryCode})` : ''} · Options: {selectedOptions.length}</p>
                </div>
              </div>

              <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={declarationAccepted}
                  onChange={(e) => setDeclarationAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I confirm this is a <strong>Trial / Sandbox Verification</strong> submission to
                  validate the student application workflow. Live admission tables will not be modified.
                </span>
              </label>

              <div className="flex justify-end">
                <Button
                  loading={submitTrialMutation.isPending}
                  disabled={!declarationAccepted}
                  onClick={() => submitTrialMutation.mutate()}
                >
                  <FlaskConical className="h-4 w-4" />
                  Submit Trial Registration (Sandbox)
                </Button>
              </div>
            </div>
          )}

          {/* STEP 9: FEE PAYMENT SANDBOX PREVIEW */}
          {stepIndex === 8 && (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CreditCard className="h-5 w-5" />
                <p className="font-bold">
                  Fee Payment Step — Sandbox Preview Complete
                </p>
              </div>
              {submittedTrialCode ? (
                <p className="text-xs text-emerald-900">
                  Trial Sandbox Code: <strong className="font-mono">{submittedTrialCode}</strong> has been saved in the isolated Trial Sandbox log. No live payment gateway call or live application record was created.
                </p>
              ) : (
                <p className="text-xs text-emerald-900">
                  This is the final SBI e-Pay / Fee Payment screen students see after submitting Step 8. Go back to Step 8 to record a saved trial run if needed.
                </p>
              )}
              <Button size="sm" variant="outline" onClick={resetAll}>
                <RotateCcw className="h-3.5 w-3.5" />
                Start Another Trial Application
              </Button>
            </div>
          )}

          {/* Step Prev / Next Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <Button
              size="sm"
              variant="outline"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Previous Step
            </Button>
            <span className="text-xs font-medium text-slate-500">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
            <Button
              size="sm"
              disabled={stepIndex === STEPS.length - 1}
              onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
            >
              Next Step
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
