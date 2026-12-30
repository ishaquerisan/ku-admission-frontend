import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Building2,
  Camera,
  CheckCircle2,
  CreditCard,
  Crop,
  GraduationCap,
  Info,
  Landmark,
  ListOrdered,
  Lock,
  PenTool,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  applicationsApi,
  type EligibleCollegeCourseOffering,
  type PaymentMethodType,
} from '../api/applications.api';
import {
  level3Api,
  type PublicSubjectItem,
} from '@/features/education-boards/api/level3.api';
import {
  INDIA_STATES,
  getDistrictsByState,
  getTaluksByDistrict,
} from '@/constants/kerala-locations';
import {
  courseEligibilityRulesApi,
  type FindEligibleCoursesResponse,
} from '@/features/eligibility-index/api/course-eligibility-rules.api';
import { usePortalControls } from '@/features/system-settings/api/system-settings.api';
import { extractErrorMessage } from '@/lib/utils';
import { formatDateTimeIST } from '@/lib/formatters';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import {
  ImageCropModal,
  type CropPreset,
} from '@/components/common/ImageCropModal';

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
  {
    type: 'SPECIAL_CATEGORY' as const,
    code: 'PWD',
    label: 'Persons with Disabilities (PWD)',
  },
];

const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface AddressFormState {
  addressLine1: string;
  addressLine2: string;
  locality: string;
  postOffice: string;
  pinCode: string;
  district: string;
  state: string;
}

const DEFAULT_ADDRESS: AddressFormState = {
  addressLine1: '',
  addressLine2: '',
  locality: '',
  postOffice: '',
  pinCode: '',
  district: 'Kannur',
  state: 'Kerala',
};

function addressesMatch(a: AddressFormState, b: AddressFormState): boolean {
  return (
    a.addressLine1.trim() === b.addressLine1.trim() &&
    a.addressLine2.trim() === b.addressLine2.trim() &&
    a.locality.trim() === b.locality.trim() &&
    a.postOffice.trim() === b.postOffice.trim() &&
    a.pinCode.trim() === b.pinCode.trim() &&
    a.district.trim() === b.district.trim() &&
    a.state.trim() === b.state.trim()
  );
}

function AddressFieldsGrid({
  value,
  onChange,
  disabled,
  showTaluk = true,
}: {
  value: AddressFormState;
  onChange: (next: AddressFormState) => void;
  disabled: boolean;
  showTaluk?: boolean;
}) {
  const districts = getDistrictsByState(value.state);
  const taluks =
    showTaluk && value.state.trim().toLowerCase() === 'kerala'
      ? getTaluksByDistrict(value.district)
      : [];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Input
        label="Address Line 1"
        disabled={disabled}
        value={value.addressLine1}
        onChange={(e) => onChange({ ...value, addressLine1: e.target.value })}
      />
      <Input
        label="Address Line 2"
        disabled={disabled}
        value={value.addressLine2}
        onChange={(e) => onChange({ ...value, addressLine2: e.target.value })}
      />
      <Select
        label="State"
        disabled={disabled}
        value={value.state}
        onChange={(e) => {
          const nextState = e.target.value;
          const nextDistricts = getDistrictsByState(nextState);
          onChange({
            ...value,
            state: nextState,
            district: nextDistricts[0] || '',
            locality: '',
          });
        }}
      >
        {INDIA_STATES.map((st) => (
          <option key={st} value={st}>
            {st}
          </option>
        ))}
      </Select>
      {districts.length > 0 ? (
        <Select
          label="District"
          disabled={disabled}
          value={value.district}
          onChange={(e) =>
            onChange({
              ...value,
              district: e.target.value,
              locality: '',
            })
          }
        >
          <option value="">Select district...</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          label="District"
          disabled={disabled}
          value={value.district}
          onChange={(e) => onChange({ ...value, district: e.target.value })}
        />
      )}
      {showTaluk &&
        (taluks.length > 0 ? (
          <Select
            label="Taluk"
            disabled={disabled}
            value={value.locality}
            onChange={(e) => onChange({ ...value, locality: e.target.value })}
          >
            <option value="">Select taluk...</option>
            {taluks.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            label="Taluk / Locality"
            disabled={disabled}
            value={value.locality}
            onChange={(e) => onChange({ ...value, locality: e.target.value })}
          />
        ))}
      <Input
        label="Post Office"
        disabled={disabled}
        value={value.postOffice}
        onChange={(e) => onChange({ ...value, postOffice: e.target.value })}
      />
      <Input
        label="PIN Code"
        disabled={disabled}
        value={value.pinCode}
        onChange={(e) => onChange({ ...value, pinCode: e.target.value })}
      />
    </div>
  );
}

interface SelectedSubjectRow {
  rowId: string;
  boardStreamSubjectPublicId: string;
  obtainedMarks: string;
  theoryObtained: string;
  practicalObtained: string;
  internalObtained: string;
}

function createEmptySubjectRow(boardStreamSubjectPublicId = ''): SelectedSubjectRow {
  return {
    rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    boardStreamSubjectPublicId,
    obtainedMarks: '',
    theoryObtained: '',
    practicalObtained: '',
    internalObtained: '',
  };
}

function SubjectMarksSectionBox({
  title,
  description,
  addLabel,
  availableSubjects,
  rows,
  onChangeRows,
  disabled,
  allowAdd = false,
  maxRows,
  fixedRowCount = 0,
  slotLabels,
  optionalRowIndices,
  lockedRowIndices,
}: {
  title: string;
  description: string;
  addLabel?: string;
  availableSubjects: PublicSubjectItem[];
  rows: SelectedSubjectRow[];
  onChangeRows: (next: SelectedSubjectRow[]) => void;
  disabled: boolean;
  allowAdd?: boolean;
  maxRows?: number;
  fixedRowCount?: number;
  slotLabels?: (index: number) => string;
  optionalRowIndices?: Set<number>;
  lockedRowIndices?: Set<number>;
}) {
  const subjectById = React.useMemo(
    () => new Map(availableSubjects.map((s) => [s.publicId, s])),
    [availableSubjects],
  );
  const selectedIds = new Set(
    rows.map((r) => r.boardStreamSubjectPublicId).filter(Boolean),
  );
  const limit = maxRows ?? availableSubjects.length;
  const canAddMore =
    allowAdd &&
    !disabled &&
    rows.length < Math.min(limit, availableSubjects.length);

  const hasRemovableRows = !disabled && rows.length > fixedRowCount;

  const updateRow = (rowId: string, patch: Partial<SelectedSubjectRow>) => {
    onChangeRows(
      rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)),
    );
  };

  const removeRow = (rowId: string) => {
    onChangeRows(rows.filter((r) => r.rowId !== rowId));
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-slate-50/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-foreground-muted">{description}</p>
        </div>
        {allowAdd && !disabled && canAddMore && addLabel && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChangeRows([...rows, createEmptySubjectRow()])}
          >
            <Plus className="h-3.5 w-3.5" />
            {addLabel}
          </Button>
        )}
      </div>

      {availableSubjects.length === 0 ? (
        <p className="text-xs text-foreground-muted">
          No subjects configured in this category for the selected board and stream.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-foreground-muted">
          No subject slots configured.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="hidden grid-cols-12 gap-3 px-1 text-[11px] font-semibold uppercase tracking-wide text-foreground-muted sm:grid">
            <span className={hasRemovableRows ? 'col-span-5' : 'col-span-6'}>
              Subject
            </span>
            <span className="col-span-2">Max Marks</span>
            <span className="col-span-4">Scored Marks</span>
            {hasRemovableRows && <span className="col-span-1 text-right">Action</span>}
          </div>
          {rows.map((row, idx) => {
            const subj = row.boardStreamSubjectPublicId
              ? subjectById.get(row.boardStreamSubjectPublicId)
              : undefined;
            const optionsForRow = availableSubjects.filter(
              (s) =>
                s.publicId === row.boardStreamSubjectPublicId ||
                !selectedIds.has(s.publicId),
            );
            const isOptionalRow = Boolean(optionalRowIndices?.has(idx));
            const isLockedSubject = Boolean(lockedRowIndices?.has(idx));
            const isRemovable = !disabled && idx >= fixedRowCount;
            const slotLabel = slotLabels ? slotLabels(idx) : undefined;

            return (
              <div
                key={row.rowId}
                className="grid grid-cols-1 items-center gap-3 rounded-md border border-border bg-surface p-3 sm:grid-cols-12"
              >
                <div className={hasRemovableRows ? 'sm:col-span-5' : 'sm:col-span-6'}>
                  {slotLabel && (
                    <label className="mb-1 block text-xs font-medium text-foreground-muted">
                      {slotLabel}
                    </label>
                  )}
                  <select
                    disabled={disabled || isLockedSubject}
                    value={row.boardStreamSubjectPublicId}
                    onChange={(e) =>
                      updateRow(row.rowId, {
                        boardStreamSubjectPublicId: e.target.value,
                        obtainedMarks: '',
                        theoryObtained: '',
                        practicalObtained: '',
                        internalObtained: '',
                      })
                    }
                    className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground disabled:bg-slate-100"
                  >
                    <option value="">
                      {isOptionalRow
                        ? 'None / Optional (Skip)'
                        : 'Select subject...'}
                    </option>
                    {optionsForRow.map((opt) => (
                      <option key={opt.publicId} value={opt.publicId}>
                        {opt.boardSubjectName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-foreground-muted sm:hidden">
                    Max Marks
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={subj ? String(subj.totalMaxMarks) : '—'}
                    className="h-9 w-full rounded-md border border-border bg-slate-100 px-3 text-sm font-semibold tabular-nums text-primary"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-foreground-muted sm:hidden">
                    Scored Marks
                  </label>
                  {!subj || subj.marksStructureType === 'TOTAL_ONLY' ? (
                    <input
                      type="number"
                      min={0}
                      max={subj?.totalMaxMarks}
                      step="any"
                      disabled={disabled || !subj}
                      value={row.obtainedMarks}
                      onChange={(e) =>
                        updateRow(row.rowId, { obtainedMarks: e.target.value })
                      }
                      placeholder={
                        subj
                          ? `0 – ${subj.totalMaxMarks}`
                          : isOptionalRow
                            ? 'Optional'
                            : 'Select subject first'
                      }
                      className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm tabular-nums disabled:bg-slate-100"
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={subj.theoryMaxMarks ?? subj.totalMaxMarks}
                        step="any"
                        disabled={disabled}
                        value={row.theoryObtained}
                        onChange={(e) =>
                          updateRow(row.rowId, { theoryObtained: e.target.value })
                        }
                        placeholder={`Theory (/${subj.theoryMaxMarks})`}
                        className="h-9 w-28 rounded-md border border-border bg-surface px-2 text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        max={subj.practicalMaxMarks ?? subj.totalMaxMarks}
                        step="any"
                        disabled={disabled}
                        value={row.practicalObtained}
                        onChange={(e) =>
                          updateRow(row.rowId, { practicalObtained: e.target.value })
                        }
                        placeholder={`Pract (/${subj.practicalMaxMarks})`}
                        className="h-9 w-28 rounded-md border border-border bg-surface px-2 text-xs tabular-nums"
                      />
                      {subj.marksStructureType === 'THEORY_PRACTICAL_INTERNAL' && (
                        <input
                          type="number"
                          min={0}
                          max={subj.internalMaxMarks ?? subj.totalMaxMarks}
                          step="any"
                          disabled={disabled}
                          value={row.internalObtained}
                          onChange={(e) =>
                            updateRow(row.rowId, { internalObtained: e.target.value })
                          }
                          placeholder={`Int (/${subj.internalMaxMarks})`}
                          className="h-9 w-24 rounded-md border border-border bg-surface px-2 text-xs tabular-nums"
                        />
                      )}
                    </div>
                  )}
                </div>

                {hasRemovableRows && (
                  <div className="flex justify-end sm:col-span-1">
                    {isRemovable && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-status-danger"
                        onClick={() => removeRow(row.rowId)}
                        title="Remove extra subject"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getMaxDateOfBirth(minAgeYears = 16): string {
  const today = new Date();
  const cutoff = new Date(
    today.getFullYear() - minAgeYears,
    today.getMonth(),
    today.getDate(),
  );
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${cutoff.getFullYear()}-${pad(cutoff.getMonth() + 1)}-${pad(cutoff.getDate())}`;
}

export function StudentApplicationWizardPage() {
  const { applicationPublicId = '' } = useParams();
  const queryClient = useQueryClient();
  const maxDateOfBirth = React.useMemo(() => getMaxDateOfBirth(16), []);
  const [step, setStep] = React.useState<string>('personal');
  const [declarationAccepted, setDeclarationAccepted] = React.useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState(false);
  // --- Fee Payment (Step 9 - SBI ePay Dummy Mode) state ---
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethodType>('UPI');
  const [upiIdInput, setUpiIdInput] = React.useState('student@sbi');
  const [netBankingBank, setNetBankingBank] = React.useState(
    'State Bank of India (SBI)',
  );
  const [cardLast4Input, setCardLast4Input] = React.useState('4242');

  const [eligibleCoursesResult, setEligibleCoursesResult] =
    React.useState<FindEligibleCoursesResponse | null>(null);
  const [eligibleCoursesError, setEligibleCoursesError] = React.useState<string | null>(
    null,
  );

  const appQuery = useQuery({
    queryKey: ['student', 'application', applicationPublicId],
    queryFn: () => applicationsApi.getPreview(applicationPublicId),
    enabled: Boolean(applicationPublicId),
  });

  const portalControls = usePortalControls();
  const app = appQuery.data;
  const isLocked = Boolean(
    !portalControls.studentProfileEditAllowed ||
      app?.lockedAt ||
      (app && app.status !== 'DRAFT' && app.status !== 'READY_FOR_SUBMISSION'),
  );
  const isOptionsLocked = Boolean(
    !portalControls.studentOptionChangeAllowed ||
      (app && (app.status === 'COMPLETED' || app.paymentStatus === 'PAID')),
  );

  // --- Form states ---
  const [personal, setPersonal] = React.useState({
    fullName: '',
    dateOfBirth: '',
    gender: 'FEMALE',
    nationality: 'Indian',
    placeOfBirth: '',
    alternateMobile: '',
    guardianName: '',
    guardianMobile: '',
  });

  const [permanentAddress, setPermanentAddress] = React.useState<AddressFormState>({
    ...DEFAULT_ADDRESS,
  });
  const [currentAddress, setCurrentAddress] = React.useState<AddressFormState>({
    ...DEFAULT_ADDRESS,
  });
  const [sameAsPermanent, setSameAsPermanent] = React.useState(true);

  const [exam, setExam] = React.useState({
    boardPublicId: '',
    schemePublicId: '',
    boardStreamPublicId: '',
    qualifyingExamName: 'Higher Secondary (Plus Two)',
    registerNumber: '',
    passingYear: 2026,
    resultStatus: 'PASSED' as 'PASSED' | 'RESULT_AWAITED',
    institutionName: '',
    attemptCount: 1,
    isBettermentExam: false,
  });

  const [languageRows, setLanguageRows] = React.useState<SelectedSubjectRow[]>([]);
  const [otherSubjectRows, setOtherSubjectRows] = React.useState<SelectedSubjectRow[]>(
    [],
  );
  const initializedMarksKeyRef = React.useRef<string>('');

  const [selectedCategoryCode, setSelectedCategoryCode] = React.useState<string>('');
  const [selectedSubcategoryCode, setSelectedSubcategoryCode] = React.useState<string>('');
  const [selectedClaims, setSelectedClaims] = React.useState<
    Array<{ claimType: 'RESERVATION' | 'WEIGHTAGE' | 'SPECIAL_CATEGORY'; claimCode: string; certificateNumber: string; issuingAuthority: string }>
  >([]);

  const [cropState, setCropState] = React.useState<{
    preset: CropPreset;
    file: File;
  } | null>(null);
  const [docPreviews, setDocPreviews] = React.useState<Record<string, string>>({});
  const photoInputRef = React.useRef<HTMLInputElement | null>(null);
  const signatureInputRef = React.useRef<HTMLInputElement | null>(null);

  // --- Option Selection (Step 7) state ---
  const [optionBrowseMode, setOptionBrowseMode] = React.useState<
    'BY_COLLEGE' | 'BY_COURSE'
  >('BY_COLLEGE');
  const [selectedCollegePublicId, setSelectedCollegePublicId] = React.useState('');
  const [selectedOfferingForCollege, setSelectedOfferingForCollege] =
    React.useState('');
  const [selectedCoursePublicId, setSelectedCoursePublicId] = React.useState('');
  const [selectedOfferingForCourse, setSelectedOfferingForCourse] =
    React.useState('');
  const [selectedOptions, setSelectedOptions] = React.useState<
    EligibleCollegeCourseOffering[]
  >([]);

  React.useEffect(() => {
    if (!app) return;
    if (app.personal) {
      setPersonal({
        fullName: app.personal.fullName || '',
        dateOfBirth: app.personal.dateOfBirth || '',
        gender: app.personal.gender || 'FEMALE',
        nationality: app.personal.nationality || 'Indian',
        placeOfBirth: app.personal.placeOfBirth || '',
        alternateMobile: app.personal.alternateMobile || '',
        guardianName: app.personal.guardianName || '',
        guardianMobile: app.personal.guardianMobile || '',
      });
    }
    const perm = app.addresses.find((a) => a.addressType === 'PERMANENT');
    const comm = app.addresses.find((a) => a.addressType === 'COMMUNICATION');
    const mapAddr = (a: NonNullable<typeof comm>): AddressFormState => ({
      addressLine1: a.addressLine1,
      addressLine2: a.addressLine2 || '',
      locality: a.locality || '',
      postOffice: a.postOffice || '',
      pinCode: a.pinCode,
      district: a.district || 'Kannur',
      state: a.state || 'Kerala',
    });

    if (perm && comm) {
      const mappedPerm = mapAddr(perm);
      const mappedComm = mapAddr(comm);
      setPermanentAddress(mappedPerm);
      setCurrentAddress(mappedComm);
      setSameAsPermanent(addressesMatch(mappedPerm, mappedComm));
    } else if (perm) {
      const mappedPerm = mapAddr(perm);
      setPermanentAddress(mappedPerm);
      setCurrentAddress(mappedPerm);
      setSameAsPermanent(true);
    } else if (comm) {
      const mappedComm = mapAddr(comm);
      setPermanentAddress(mappedComm);
      setCurrentAddress(mappedComm);
      setSameAsPermanent(true);
    }
    if (app.academicRecord) {
      setExam({
        boardPublicId: app.academicRecord.boardPublicId || '',
        schemePublicId: app.academicRecord.schemePublicId || '',
        boardStreamPublicId: app.academicRecord.boardStreamPublicId || '',
        qualifyingExamName: app.academicRecord.qualifyingExamName || 'Higher Secondary (Plus Two)',
        registerNumber: app.academicRecord.registerNumber || '',
        passingYear: app.academicRecord.passingYear || 2026,
        resultStatus: app.academicRecord.resultStatus || 'PASSED',
        institutionName: app.academicRecord.institutionName || '',
        attemptCount: app.academicRecord.attemptCount || 1,
        isBettermentExam: app.academicRecord.isBettermentExam || false,
      });
    }
    if (app.claims) {
      setSelectedClaims(
        app.claims.map((c) => ({
          claimType: c.claimType,
          claimCode: c.claimCode,
          certificateNumber: c.certificateNumber || '',
          issuingAuthority: c.issuingAuthority || '',
        })),
      );
    }
  }, [app]);

  // --- Level 3 Cascading Reference Queries ---
  const reservationCategoriesQuery = useQuery({
    queryKey: ['student', 'reservation-categories'],
    queryFn: applicationsApi.listReservationCategories,
  });

  const eligibleCollegeCoursesQuery = useQuery({
    queryKey: ['student', 'eligible-college-courses', applicationPublicId],
    queryFn: () => applicationsApi.getEligibleCollegeCourses(applicationPublicId),
    enabled:
      Boolean(applicationPublicId) &&
      step === 'options' &&
      Boolean(app?.academicRecord?.subjectMarks?.length),
  });

  const paymentSummaryQuery = useQuery({
    queryKey: ['student', 'payment-summary', applicationPublicId],
    queryFn: () => applicationsApi.getPaymentSummary(applicationPublicId),
    enabled: Boolean(applicationPublicId) && step === 'payment',
  });

  // Hydrate saved Option Preferences from app.options
  React.useEffect(() => {
    if (!app?.options) return;
    setSelectedOptions(
      app.options
        .filter((o) => o.collegeCoursePublicId && o.college && o.course)
        .map((o) => ({
          collegeCoursePublicId: o.collegeCoursePublicId,
          collegeProgrammeCode: o.collegeProgrammeCode,
          college: o.college!,
          course: o.course!,
        })),
    );
  }, [app?.options]);

  const reservationCategories = React.useMemo(
    () => reservationCategoriesQuery.data || [],
    [reservationCategoriesQuery.data],
  );

  // Sync saved reservation category + SEBC subcategory + weightage claims from app.claims
  React.useEffect(() => {
    if (!app?.claims) return;
    const mainCodes = new Set(reservationCategories.map((c) => c.code.toUpperCase()));
    const subCodes = new Set(
      reservationCategories.flatMap((c) =>
        (c.subcategories || []).map((s) => s.code.toUpperCase()),
      ),
    );
    const savedMain = app.claims.find((c) =>
      mainCodes.has(c.claimCode.toUpperCase()),
    );
    const savedSub = app.claims.find((c) =>
      subCodes.has(c.claimCode.toUpperCase()),
    );
    if (savedMain) {
      setSelectedCategoryCode(savedMain.claimCode.toUpperCase());
    }
    if (savedSub) {
      setSelectedSubcategoryCode(savedSub.claimCode.toUpperCase());
    }
    setSelectedClaims(
      app.claims
        .filter(
          (c) =>
            !mainCodes.has(c.claimCode.toUpperCase()) &&
            !subCodes.has(c.claimCode.toUpperCase()),
        )
        .map((c) => ({
          claimType: c.claimType,
          claimCode: c.claimCode,
          certificateNumber: c.certificateNumber || '',
          issuingAuthority: c.issuingAuthority || '',
        })),
    );
  }, [app?.claims, reservationCategories]);

  const boardsQuery = useQuery({
    queryKey: ['public-config', 'boards'],
    queryFn: level3Api.getPublicBoards,
  });

  const streamsQuery = useQuery({
    queryKey: ['public-config', 'streams-by-board', exam.boardPublicId],
    queryFn: () => level3Api.getPublicStreamsByBoard(exam.boardPublicId),
    enabled: Boolean(exam.boardPublicId),
  });

  // If saved draft had an AcademicStream publicId before board_streams were seeded,
  // auto-sync to the matching BoardStream publicId by streamName.
  React.useEffect(() => {
    const options = streamsQuery.data;
    if (!options || options.length === 0) return;
    if (
      exam.boardStreamPublicId &&
      options.some((o) => o.publicId === exam.boardStreamPublicId)
    ) {
      return;
    }
    const savedStreamName = app?.academicRecord?.streamName;
    if (savedStreamName) {
      const match = options.find(
        (o) => o.streamName.toLowerCase() === savedStreamName.toLowerCase(),
      );
      if (match) {
        setExam((prev) => ({ ...prev, boardStreamPublicId: match.publicId }));
      }
    }
  }, [streamsQuery.data, exam.boardStreamPublicId, app?.academicRecord?.streamName]);

  const subjectsQuery = useQuery({
    queryKey: ['public-config', 'subjects', exam.boardStreamPublicId],
    queryFn: () => level3Api.getPublicSubjects(exam.boardStreamPublicId),
    enabled: Boolean(exam.boardStreamPublicId),
  });

  const allSubjects = React.useMemo(
    () => subjectsQuery.data || [],
    [subjectsQuery.data],
  );
  const languageSubjects = React.useMemo(
    () => allSubjects.filter((s) => s.isLanguage),
    [allSubjects],
  );
  const otherSubjects = React.useMemo(
    () => allSubjects.filter((s) => !s.isLanguage),
    [allSubjects],
  );

  const selectedBoard = React.useMemo(
    () => (boardsQuery.data || []).find((b) => b.publicId === exam.boardPublicId),
    [boardsQuery.data, exam.boardPublicId],
  );
  const boardMaxSubjectCount = selectedBoard?.maximumSubjectCount ?? 6;
  // Total board subjects minus 2 language slots => 6 -> 4 core boxes; 5 -> 3 core boxes (+1 optional extra)
  const defaultOtherSubjectCount = Math.max(1, boardMaxSubjectCount - 2);
  const allowExtraOtherSubject = boardMaxSubjectCount === 5;
  const maxOtherSubjectCount = allowExtraOtherSubject
    ? defaultOtherSubjectCount + 1
    : defaultOtherSubjectCount;

  const englishSubject = React.useMemo(
    () =>
      languageSubjects.find(
        (s) =>
          s.languageType === 'ENGLISH' ||
          s.boardSubjectName.toLowerCase().includes('english'),
      ) || languageSubjects[0],
    [languageSubjects],
  );

  // Hydrate fixed Language slots (1st English default + 2nd optional) & board-based Core subject slots
  React.useEffect(() => {
    if (!exam.boardStreamPublicId || allSubjects.length === 0) return;

    const savedMarks = app?.academicRecord?.subjectMarks || [];
    const initKey = `${exam.boardStreamPublicId}:${boardMaxSubjectCount}:${savedMarks.length}`;
    if (initializedMarksKeyRef.current === initKey) return;
    initializedMarksKeyRef.current = initKey;

    const savedLangRows: SelectedSubjectRow[] = [];
    const savedOtherRows: SelectedSubjectRow[] = [];

    for (const sm of savedMarks) {
      const matched = allSubjects.find(
        (s) =>
          s.boardSubjectCode === sm.subjectCode ||
          s.boardSubjectName.toLowerCase() === sm.subjectName.toLowerCase(),
      );
      if (!matched) continue;
      const row: SelectedSubjectRow = {
        rowId: `saved-${matched.publicId}`,
        boardStreamSubjectPublicId: matched.publicId,
        obtainedMarks: sm.obtainedMarks !== null ? String(sm.obtainedMarks) : '',
        theoryObtained: sm.theoryObtained !== null ? String(sm.theoryObtained) : '',
        practicalObtained:
          sm.practicalObtained !== null ? String(sm.practicalObtained) : '',
        internalObtained:
          sm.internalObtained !== null ? String(sm.internalObtained) : '',
      };
      if (matched.isLanguage) {
        savedLangRows.push(row);
      } else {
        savedOtherRows.push(row);
      }
    }

    // Languages: fixed 2 slots (Slot 1 = English default, Slot 2 = optional 2nd language)
    if (languageSubjects.length > 0) {
      const savedEnglish = englishSubject
        ? savedLangRows.find(
            (r) => r.boardStreamSubjectPublicId === englishSubject.publicId,
          )
        : undefined;
      const firstLangRow =
        savedEnglish ||
        createEmptySubjectRow(englishSubject ? englishSubject.publicId : '');
      const secondSavedLang = savedLangRows.find(
        (r) => r.boardStreamSubjectPublicId !== firstLangRow.boardStreamSubjectPublicId,
      );
      const secondLangRow = secondSavedLang || createEmptySubjectRow('');
      setLanguageRows(
        languageSubjects.length > 1 ? [firstLangRow, secondLangRow] : [firstLangRow],
      );
    } else {
      setLanguageRows([]);
    }

    // Core / Other Subjects: default count based on board (4 for max 6; 3 for max 5 with optional +1 extra)
    if (otherSubjects.length > 0) {
      const targetDefault = Math.min(defaultOtherSubjectCount, otherSubjects.length);
      const cappedSaved = savedOtherRows.slice(
        0,
        Math.min(maxOtherSubjectCount, otherSubjects.length),
      );
      const padded = [...cappedSaved];
      while (padded.length < targetDefault) {
        padded.push(createEmptySubjectRow(''));
      }
      setOtherSubjectRows(padded);
    } else {
      setOtherSubjectRows([]);
    }
  }, [
    exam.boardStreamPublicId,
    boardMaxSubjectCount,
    defaultOtherSubjectCount,
    maxOtherSubjectCount,
    allSubjects,
    languageSubjects,
    otherSubjects,
    englishSubject,
    app?.academicRecord?.subjectMarks,
  ]);

  const refreshApp = () =>
    queryClient.invalidateQueries({
      queryKey: ['student', 'application', applicationPublicId],
    });

  const findEligibleCoursesMut = useMutation({
    mutationFn: () => {
      setEligibleCoursesError(null);
      return courseEligibilityRulesApi.findEligibleCourses({
        applicationPublicId,
      });
    },
    onSuccess: (res) => {
      setEligibleCoursesResult(res);
      toast.success(
        `Evaluated ${res.activeRulesEvaluated} course rule(s): ${res.eligibleCourses.length} eligible course(s) found.`,
      );
    },
    onError: (err) => {
      const msg = extractErrorMessage(err);
      setEligibleCoursesError(msg);
      toast.error(msg);
    },
  });

  const savePersonalMut = useMutation({
    mutationFn: () => applicationsApi.savePersonal(applicationPublicId, personal),
    onSuccess: () => {
      toast.success('Personal details saved.');
      refreshApp();
      setStep('address');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveAddressMut = useMutation({
    mutationFn: () =>
      applicationsApi.saveAddresses(applicationPublicId, {
        addresses: [
          { addressType: 'PERMANENT', ...permanentAddress },
          {
            addressType: 'COMMUNICATION',
            ...(sameAsPermanent ? permanentAddress : currentAddress),
          },
        ],
      }),
    onSuccess: () => {
      toast.success('Address saved.');
      refreshApp();
      setStep('qualifying_exam');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveExamMut = useMutation({
    mutationFn: () => {
      const restExam = { ...exam };
      delete (restExam as { schemePublicId?: string }).schemePublicId;
      return applicationsApi.saveAcademicRecord(applicationPublicId, {
        ...restExam,
        expectedVersion: app?.version,
      });
    },
    onSuccess: () => {
      toast.success('Qualifying examination details saved.');
      refreshApp();
      setStep('subject_marks');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveMarksMut = useMutation({
    mutationFn: () => {
      const subjectById = new Map(allSubjects.map((s) => [s.publicId, s]));
      const combinedRows = [...languageRows, ...otherSubjectRows].filter(
        (r) => r.boardStreamSubjectPublicId,
      );

      if (combinedRows.length === 0) {
        throw new Error('Please select at least one subject and enter obtained marks.');
      }

      const marks = combinedRows.map((row) => {
        const s = subjectById.get(row.boardStreamSubjectPublicId);
        if (!s) {
          throw new Error('One of the selected subjects is invalid.');
        }
        if (s.marksStructureType === 'TOTAL_ONLY') {
          if (row.obtainedMarks === '') {
            throw new Error(`Please enter scored marks for ${s.boardSubjectName}.`);
          }
          const num = Number(row.obtainedMarks);
          if (Number.isNaN(num) || num < 0 || num > s.totalMaxMarks) {
            throw new Error(
              `Scored marks for ${s.boardSubjectName} must be between 0 and ${s.totalMaxMarks}.`,
            );
          }
          return {
            boardStreamSubjectPublicId: s.publicId,
            obtainedMarks: num,
          };
        }
        if (
          row.theoryObtained === '' &&
          row.practicalObtained === '' &&
          row.internalObtained === ''
        ) {
          throw new Error(`Please enter scored marks for ${s.boardSubjectName}.`);
        }
        return {
          boardStreamSubjectPublicId: s.publicId,
          theoryObtained:
            row.theoryObtained !== '' ? Number(row.theoryObtained) : null,
          practicalObtained:
            row.practicalObtained !== '' ? Number(row.practicalObtained) : null,
          internalObtained:
            row.internalObtained !== '' ? Number(row.internalObtained) : null,
        };
      });

      return applicationsApi.saveSubjectMarks(applicationPublicId, {
        marks,
        expectedVersion: app?.version,
      });
    },
    onSuccess: () => {
      toast.success('Subject marks validated and saved.');
      refreshApp();
      setStep('claims');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveClaimsMut = useMutation({
    mutationFn: () => {
      if (!selectedCategoryCode) {
        throw new Error('Please select a Reservation Category.');
      }
      const chosenCat = reservationCategories.find(
        (c) => c.code === selectedCategoryCode,
      );
      if (
        chosenCat &&
        chosenCat.subcategories.length > 0 &&
        !selectedSubcategoryCode
      ) {
        throw new Error(
          `Please select a subcategory for ${chosenCat.name} (${chosenCat.code}).`,
        );
      }

      const payloadClaims: Array<{
        claimType: 'RESERVATION' | 'WEIGHTAGE' | 'SPECIAL_CATEGORY';
        claimCode: string;
        certificateNumber?: string;
        issuingAuthority?: string;
      }> = [
        {
          claimType: 'RESERVATION',
          claimCode: selectedCategoryCode,
        },
        ...(chosenCat &&
        chosenCat.subcategories.length > 0 &&
        selectedSubcategoryCode
          ? [
              {
                claimType: 'RESERVATION' as const,
                claimCode: selectedSubcategoryCode,
              },
            ]
          : []),
        ...selectedClaims,
      ];

      return applicationsApi.saveClaims(applicationPublicId, {
        claims: payloadClaims,
        expectedVersion: app?.version,
      });
    },
    onSuccess: () => {
      toast.success('Reservation category and claims saved.');
      refreshApp();
      setStep('documents');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const uploadDocMut = useMutation({
    mutationFn: ({
      documentCode,
      file,
    }: {
      documentCode: CropPreset;
      file: File;
    }) => applicationsApi.uploadDocument(applicationPublicId, documentCode, file),
    onSuccess: (_uploaded, variables) => {
      toast.success(
        variables.documentCode === 'PHOTO'
          ? 'Passport photograph cropped, compressed, and uploaded.'
          : 'Signature cropped, compressed, and uploaded.',
      );
      setCropState(null);
      refreshApp();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const handleSelectImageForCrop = (
    preset: CropPreset,
    file: File | undefined,
  ) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error('Please select a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      toast.error('Image exceeds maximum allowed size of 5 MB.');
      return;
    }
    setCropState({ preset, file });
  };

  const activePhotoDoc = React.useMemo(
    () =>
      (app?.documents || []).find(
        (d) => d.documentCode === 'PHOTO' && d.documentStatus === 'UPLOADED',
      ) || null,
    [app?.documents],
  );
  const activeSignatureDoc = React.useMemo(
    () =>
      (app?.documents || []).find(
        (d) => d.documentCode === 'SIGNATURE' && d.documentStatus === 'UPLOADED',
      ) || null,
    [app?.documents],
  );

  React.useEffect(() => {
    const docsToLoad = [activePhotoDoc, activeSignatureDoc].filter(Boolean) as Array<{
      publicId: string;
      documentCode: string;
    }>;
    if (!applicationPublicId || docsToLoad.length === 0) {
      setDocPreviews({});
      return;
    }
    let cancelled = false;
    const createdUrls: string[] = [];

    Promise.all(
      docsToLoad.map(async (d) => {
        try {
          const url = await applicationsApi.fetchDocumentBlobUrl(
            applicationPublicId,
            d.publicId,
          );
          createdUrls.push(url);
          return [d.publicId, url] as const;
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      if (cancelled) {
        createdUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      const next: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setDocPreviews(next);
    });

    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [applicationPublicId, activePhotoDoc?.publicId, activeSignatureDoc?.publicId]);

  const saveOptionsMut = useMutation({
    mutationFn: () =>
      applicationsApi.saveOptions(applicationPublicId, {
        options: selectedOptions.map((o) => ({
          collegeCoursePublicId: o.collegeCoursePublicId,
        })),
        expectedVersion: app?.version,
      }),
    onSuccess: () => {
      toast.success('College & course options saved in priority order.');
      refreshApp();
      setStep('review');
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const addOptionPreference = (offering: EligibleCollegeCourseOffering) => {
    setSelectedOptions((prev) => {
      if (
        prev.some(
          (p) => p.collegeCoursePublicId === offering.collegeCoursePublicId,
        )
      ) {
        return prev;
      }
      return [...prev, offering];
    });
  };

  const removeOptionPreference = (collegeCoursePublicId: string) => {
    setSelectedOptions((prev) =>
      prev.filter((p) => p.collegeCoursePublicId !== collegeCoursePublicId),
    );
  };

  const moveOptionPreference = (fromIndex: number, toIndex: number) => {
    setSelectedOptions((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const removeDocMut = useMutation({
    mutationFn: (docId: string) =>
      applicationsApi.removeDocument(applicationPublicId, docId),
    onSuccess: () => {
      toast.success('Document removed.');
      refreshApp();
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const submitMut = useMutation({
    mutationFn: () =>
      applicationsApi.submitApplication(applicationPublicId, {
        declarationAccepted,
        expectedVersion: app?.version,
      }),
    onSuccess: (updated) => {
      toast.success('Application submitted successfully.');
      setConfirmSubmitOpen(false);
      refreshApp();
      if (updated.paymentStatus !== 'NOT_REQUIRED' && updated.paymentStatus !== 'PAID') {
        setStep('payment');
      }
    },
    onError: (e) => {
      toast.error(extractErrorMessage(e));
      setConfirmSubmitOpen(false);
    },
  });

  const dummyPayMut = useMutation({
    mutationFn: () => {
      let detail = '';
      if (paymentMethod === 'UPI') {
        detail = upiIdInput.trim() || 'student@sbi';
      } else if (paymentMethod === 'NET_BANKING') {
        detail = netBankingBank;
      } else {
        const digits = cardLast4Input.replace(/\D/g, '').slice(-4) || '4242';
        detail = `XXXX-XXXX-XXXX-${digits}`;
      }
      return applicationsApi.completeDummyPayment(applicationPublicId, {
        paymentMethod,
        paymentChannelDetail: detail,
      });
    },
    onSuccess: (res) => {
      toast.success(
        `Payment successful! Receipt ${res.payment.receiptNumber} generated.`,
      );
      refreshApp();
      queryClient.invalidateQueries({
        queryKey: ['student', 'payment-summary', applicationPublicId],
      });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  if (appQuery.isLoading || !app) {
    return <Skeleton className="h-96 w-full" />;
  }

  const toggleClaim = (opt: (typeof WEIGHTAGE_CLAIM_OPTIONS)[number]) => {
    setSelectedClaims((prev) =>
      prev.some((c) => c.claimCode === opt.code)
        ? prev.filter((c) => c.claimCode !== opt.code)
        : [
            ...prev,
            {
              claimType: opt.type,
              claimCode: opt.code,
              certificateNumber: '',
              issuingAuthority: '',
            },
          ],
    );
  };

  return (
    <div className="space-y-6">
      {/* Application Hero Header */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#124559] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#0F8B8D]/25 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <Link
              to="/student"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-100 ring-1 ring-white/15 transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Student Dashboard
            </Link>
            <h1 className="pt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
              Application {app.applicationNumber}
            </h1>
            <p className="text-xs text-slate-200/85">
              {app.academicYear?.name} · {app.applicationRouteCode} · Last saved:{' '}
              {formatDateTimeIST(app.updatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/25">
              {app.status.replace(/_/g, ' ')}
            </span>
            {isLocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-100 ring-1 ring-amber-300/30">
                <Lock className="h-3 w-3" /> Locked
              </span>
            )}
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="relative mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-200/90">Application Progress</span>
            <span className="font-bold tabular-nums text-teal-200">
              {app.completionPercentage}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-teal-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, app.completionPercentage))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Stepper (Horizontal scroll on mobile, wrapped pills on desktop) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {STEPS.map((s) => {
            const sec = app.completeness.sections.find((x) => x.sectionCode === s.key);
            const isActive = step === s.key;
            const isDone = Boolean(sec?.completed);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setStep(s.key)}
                className={
                  isActive
                    ? 'flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#17324D] to-[#0F8B8D] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition'
                    : isDone
                      ? 'flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-900 transition hover:bg-emerald-100/70'
                      : 'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-foreground'
                }
              >
                {isDone && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${isActive ? 'text-teal-200' : 'text-emerald-600'}`}
                  />
                )}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Personal */}
      {step === 'personal' && (
        <Card>
          <CardHeader>
            <CardTitle>Personal Details</CardTitle>
            <CardDescription>
              Ensure your name and date of birth match your qualifying examination certificate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                disabled={isLocked}
                value={personal.fullName}
                onChange={(e) => setPersonal({ ...personal, fullName: e.target.value })}
              />
              <Input
                label="Date of Birth"
                type="date"
                max={maxDateOfBirth}
                disabled={isLocked}
                value={personal.dateOfBirth}
                onChange={(e) => setPersonal({ ...personal, dateOfBirth: e.target.value })}
              />
              <Select
                label="Gender"
                disabled={isLocked}
                value={personal.gender}
                onChange={(e) => setPersonal({ ...personal, gender: e.target.value })}
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="TRANSGENDER">Transgender</option>
                <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
              </Select>
              <Input
                label="Nationality"
                disabled={isLocked}
                value={personal.nationality}
                onChange={(e) => setPersonal({ ...personal, nationality: e.target.value })}
              />
              <Input
                label="Guardian Name"
                disabled={isLocked}
                value={personal.guardianName}
                onChange={(e) => setPersonal({ ...personal, guardianName: e.target.value })}
              />
              <Input
                label="Guardian Mobile"
                disabled={isLocked}
                value={personal.guardianMobile}
                onChange={(e) => setPersonal({ ...personal, guardianMobile: e.target.value })}
              />
            </div>
            {!isLocked && (
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    if (
                      personal.dateOfBirth &&
                      personal.dateOfBirth > maxDateOfBirth
                    ) {
                      toast.error(
                        `Applicant must be at least 16 years old (DOB on or before ${maxDateOfBirth}).`,
                      );
                      return;
                    }
                    savePersonalMut.mutate();
                  }}
                  loading={savePersonalMut.isPending}
                >
                  Save &amp; Continue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 2: Address */}
      {step === 'address' && (
        <Card>
          <CardHeader>
            <CardTitle>Address &amp; Contact</CardTitle>
            <CardDescription>
              Enter your Permanent Address. If your Current / Communication address
              is different, uncheck the box below to enter it separately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3 rounded-lg border border-border bg-slate-50/50 p-4">
              <h3 className="text-sm font-semibold text-foreground">
                Permanent Address
              </h3>
              <AddressFieldsGrid
                value={permanentAddress}
                onChange={setPermanentAddress}
                disabled={isLocked}
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={sameAsPermanent}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setSameAsPermanent(checked);
                  if (!checked && !currentAddress.addressLine1.trim()) {
                    setCurrentAddress({ ...DEFAULT_ADDRESS });
                  }
                }}
              />
              Current address is the same as Permanent address
            </label>

            {!sameAsPermanent && (
              <div className="space-y-3 rounded-lg border border-border bg-slate-50/50 p-4">
                <h3 className="text-sm font-semibold text-foreground">
                  Current / Communication Address
                </h3>
                <AddressFieldsGrid
                  value={currentAddress}
                  onChange={setCurrentAddress}
                  disabled={isLocked}
                  showTaluk={false}
                />
              </div>
            )}

            {!isLocked && (
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    if (
                      !permanentAddress.addressLine1.trim() ||
                      !permanentAddress.pinCode.trim() ||
                      !permanentAddress.district.trim() ||
                      !permanentAddress.state.trim()
                    ) {
                      toast.error(
                        'Please fill in Address Line 1, State, District, and PIN Code for Permanent Address.',
                      );
                      return;
                    }
                    if (
                      !sameAsPermanent &&
                      (!currentAddress.addressLine1.trim() ||
                        !currentAddress.pinCode.trim() ||
                        !currentAddress.district.trim() ||
                        !currentAddress.state.trim())
                    ) {
                      toast.error(
                        'Please fill in Address Line 1, State, District, and PIN Code for Current Address.',
                      );
                      return;
                    }
                    saveAddressMut.mutate();
                  }}
                  loading={saveAddressMut.isPending}
                >
                  Save &amp; Continue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Qualifying Exam */}
      {step === 'qualifying_exam' && (
        <Card>
          <CardHeader>
            <CardTitle>Qualifying Examination (Plus Two / Equivalent)</CardTitle>
            <CardDescription>
              Select your recognised education board and academic stream to load your qualifying subjects.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Education Board"
                disabled={isLocked}
                value={exam.boardPublicId}
                onChange={(e) =>
                  setExam({
                    ...exam,
                    boardPublicId: e.target.value,
                    schemePublicId: '',
                    boardStreamPublicId: '',
                  })
                }
              >
                <option value="">Select recognised board...</option>
                {(boardsQuery.data || []).map((b) => (
                  <option key={b.publicId} value={b.publicId}>
                    {b.boardName}
                  </option>
                ))}
              </Select>
              <Select
                label="Academic Stream"
                disabled={isLocked || !exam.boardPublicId}
                value={exam.boardStreamPublicId}
                onChange={(e) => setExam({ ...exam, boardStreamPublicId: e.target.value })}
              >
                <option value="">Select stream...</option>
                {(streamsQuery.data || []).map((st) => (
                  <option key={st.publicId} value={st.publicId}>
                    {st.streamName}
                  </option>
                ))}
              </Select>
              <Input
                label="Passing Year"
                type="number"
                disabled={isLocked}
                value={exam.passingYear}
                onChange={(e) => setExam({ ...exam, passingYear: Number(e.target.value) })}
              />
              <Input
                label="Register / Roll Number"
                disabled={isLocked}
                value={exam.registerNumber}
                onChange={(e) => setExam({ ...exam, registerNumber: e.target.value })}
              />
              <Select
                label="Result Status"
                disabled={isLocked}
                value={exam.resultStatus}
                onChange={(e) =>
                  setExam({
                    ...exam,
                    resultStatus: e.target.value as 'PASSED' | 'RESULT_AWAITED',
                  })
                }
              >
                <option value="PASSED">Passed</option>
                <option value="RESULT_AWAITED">Result Awaited</option>
              </Select>
              <Input
                label="School / Institution Name"
                disabled={isLocked}
                value={exam.institutionName}
                onChange={(e) => setExam({ ...exam, institutionName: e.target.value })}
              />
              <Input
                label="Number of Attempts"
                type="number"
                min={1}
                disabled={isLocked}
                value={exam.attemptCount}
                onChange={(e) => setExam({ ...exam, attemptCount: Number(e.target.value) })}
              />
            </div>
            {!isLocked && (
              <div className="flex justify-end">
                <Button onClick={() => saveExamMut.mutate()} loading={saveExamMut.isPending}>
                  Save &amp; Continue to Marks
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Subject Marks */}
      {step === 'subject_marks' && (
        <Card>
          <CardHeader>
            <CardTitle>Qualifying Subject Marks</CardTitle>
            <CardDescription>
              Select your Language subjects and Core / Other subjects configured for your
              selected Education Board and Academic Stream. Maximum marks appear
              automatically — enter your scored marks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {!exam.boardStreamPublicId ? (
              <p className="text-sm text-foreground-muted">
                Please select and save your Education Board and Academic Stream in Step 3
                first.
              </p>
            ) : subjectsQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : allSubjects.length === 0 ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                No subjects are configured for this board and stream yet. Please go back
                to Step 3 and re-select your Education Board and Academic Stream, or
                contact the university administrator.
              </div>
            ) : (
              <>
                <SubjectMarksSectionBox
                  title="Languages"
                  description="1st Language is English by default. 2nd Language is optional."
                  availableSubjects={languageSubjects}
                  rows={languageRows}
                  onChangeRows={setLanguageRows}
                  disabled={isLocked}
                  allowAdd={false}
                  fixedRowCount={languageRows.length}
                  slotLabels={(idx) =>
                    idx === 0 ? '1st Language (Default)' : '2nd Language (Optional)'
                  }
                  optionalRowIndices={new Set([1])}
                  lockedRowIndices={englishSubject ? new Set([0]) : undefined}
                />

                <SubjectMarksSectionBox
                  title="Core & Other Subjects"
                  description={
                    allowExtraOtherSubject
                      ? `Select ${defaultOtherSubjectCount} core subjects for your board (you may optionally add 1 extra subject).`
                      : `Select your ${defaultOtherSubjectCount} core subjects for your board and enter scored marks.`
                  }
                  addLabel="Add Extra Subject"
                  availableSubjects={otherSubjects}
                  rows={otherSubjectRows}
                  onChangeRows={setOtherSubjectRows}
                  disabled={isLocked}
                  allowAdd={allowExtraOtherSubject}
                  maxRows={maxOtherSubjectCount}
                  fixedRowCount={Math.min(defaultOtherSubjectCount, otherSubjects.length)}
                  slotLabels={(idx) =>
                    idx >= defaultOtherSubjectCount
                      ? 'Extra Subject (Optional)'
                      : `Subject ${idx + 1}`
                  }
                  optionalRowIndices={
                    allowExtraOtherSubject
                      ? new Set([defaultOtherSubjectCount])
                      : undefined
                  }
                />

                {(() => {
                  const subjectById = new Map(allSubjects.map((s) => [s.publicId, s]));
                  let totalScored = 0;
                  let totalMax = 0;
                  let count = 0;
                  for (const r of [...languageRows, ...otherSubjectRows]) {
                    const subj = r.boardStreamSubjectPublicId
                      ? subjectById.get(r.boardStreamSubjectPublicId)
                      : undefined;
                    if (!subj) continue;
                    count += 1;
                    totalMax += subj.totalMaxMarks;
                    if (subj.marksStructureType === 'TOTAL_ONLY') {
                      if (r.obtainedMarks !== '') {
                        totalScored += Number(r.obtainedMarks) || 0;
                      }
                    } else {
                      totalScored +=
                        (Number(r.theoryObtained) || 0) +
                        (Number(r.practicalObtained) || 0) +
                        (Number(r.internalObtained) || 0);
                    }
                  }
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-primary/5 px-4 py-3 text-sm">
                      <span className="font-medium text-foreground">
                        Selected Subjects: <strong className="tabular-nums">{count}</strong>
                      </span>
                      <span className="font-semibold tabular-nums text-primary">
                        Total Scored: {totalScored} / {totalMax}
                      </span>
                    </div>
                  );
                })()}
              </>
            )}

            {!isLocked && allSubjects.length > 0 && (
              <div className="flex justify-end">
                <Button onClick={() => saveMarksMut.mutate()} loading={saveMarksMut.isPending}>
                  Save &amp; Continue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 5: Claims */}
      {step === 'claims' && (
        <Card>
          <CardHeader>
            <CardTitle>Reservation &amp; Weightage Claims</CardTitle>
            <CardDescription>
              Select one main Reservation Category (and subcategory if SEBC), plus any
              applicable Weightage / Special Category claims.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 1. Main Student Reservation Category (Single Selection Table) */}
            <div className="space-y-2.5">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  1. Reservation Category (Select One)
                </h3>
                <p className="text-xs text-foreground-muted">
                  Choose a single category from the university category master.
                </p>
              </div>
              {reservationCategoriesQuery.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                      <tr>
                        <th className="w-12 px-3 py-2.5 text-center">Select</th>
                        <th className="px-3 py-2.5">Code</th>
                        <th className="px-3 py-2.5">Category Name</th>
                        <th className="px-3 py-2.5">Rank List</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-surface">
                      {reservationCategories.map((cat) => {
                        const isSelected = selectedCategoryCode === cat.code;
                        return (
                          <tr
                            key={cat.publicId}
                            onClick={() => {
                              if (isLocked) return;
                              setSelectedCategoryCode(cat.code);
                              if (cat.code !== 'SEBC') {
                                setSelectedSubcategoryCode('');
                              }
                            }}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-primary/5' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="radio"
                                name="reservationCategory"
                                disabled={isLocked}
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedCategoryCode(cat.code);
                                  if (cat.code !== 'SEBC') {
                                    setSelectedSubcategoryCode('');
                                  }
                                }}
                              />
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs font-semibold text-primary">
                              {cat.code}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-foreground">
                              {cat.name}
                            </td>
                            <td className="px-3 py-2.5 text-xs text-foreground-muted">
                              {cat.rankListName || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 2. Conditional SEBC Subcategory (only shown when SEBC is selected) */}
            {(() => {
              const selectedMain = reservationCategories.find(
                (c) => c.code === selectedCategoryCode,
              );
              if (!selectedMain || selectedMain.subcategories.length === 0) {
                return null;
              }
              return (
                <div className="space-y-2.5 rounded-lg border border-primary/25 bg-primary/5 p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {selectedMain.code} Subcategory / Community (Required — Select One)
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      Select your community subcategory under {selectedMain.name}.
                    </p>
                  </div>
                  <div className="overflow-x-auto rounded-md border border-border bg-surface">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                        <tr>
                          <th className="w-12 px-3 py-2 text-center">Select</th>
                          <th className="px-3 py-2">Code</th>
                          <th className="px-3 py-2">Community</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {selectedMain.subcategories.map((sub) => {
                          const isSubSelected = selectedSubcategoryCode === sub.code;
                          return (
                            <tr
                              key={sub.publicId}
                              onClick={() => {
                                if (isLocked) return;
                                setSelectedSubcategoryCode(sub.code);
                              }}
                              className={`cursor-pointer transition-colors ${
                                isSubSelected ? 'bg-primary/5' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-3 py-2 text-center">
                                <input
                                  type="radio"
                                  name="sebcSubcategory"
                                  disabled={isLocked}
                                  checked={isSubSelected}
                                  onChange={() => setSelectedSubcategoryCode(sub.code)}
                                />
                              </td>
                              <td className="px-3 py-2 font-mono text-xs font-semibold text-primary">
                                {sub.code}
                              </td>
                              <td className="px-3 py-2 font-medium text-foreground">
                                {sub.name}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* 3. Weightage & Other Claims (Multiple Selection) */}
            <div className="space-y-2.5">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Weightage &amp; Other Claims (Optional — Multiple Allowed)
                </h3>
                <p className="text-xs text-foreground-muted">
                  Select any applicable weightage or special category claims.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {WEIGHTAGE_CLAIM_OPTIONS.map((opt) => {
                  const checked = selectedClaims.some((c) => c.claimCode === opt.code);
                  return (
                    <label
                      key={opt.code}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border p-3 text-sm hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        disabled={isLocked}
                        checked={checked}
                        onChange={() => toggleClaim(opt)}
                      />
                      <span>
                        <span className="font-medium text-foreground">{opt.label}</span>
                        <span className="ml-1.5 text-xs text-foreground-muted">
                          ({opt.type.replace('_', ' ')})
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {!isLocked && (
              <div className="flex justify-end">
                <Button onClick={() => saveClaimsMut.mutate()} loading={saveClaimsMut.isPending}>
                  Save Claims &amp; Continue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 6: Supporting Documents (Photo & Signature only, with Crop & Server Compression) */}
      {step === 'documents' && (
        <Card>
          <CardHeader>
            <CardTitle>Supporting Documents</CardTitle>
            <CardDescription>
              Upload your Student Passport Photograph and Student Signature (JPG, PNG, or
              WEBP, up to 5 MB). Each image can be cropped to standard size and is
              automatically compressed on the server.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Student Passport Photograph */}
              <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-slate-50/50 p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Camera className="h-4 w-4 text-primary" />
                        Student Passport Photograph
                      </h3>
                      <p className="mt-0.5 text-xs text-foreground-muted">
                        Passport size (35mm × 45mm) · Image only · Max 5 MB
                      </p>
                    </div>
                    <Badge variant={activePhotoDoc ? 'success' : 'warning'}>
                      {activePhotoDoc ? 'Uploaded' : 'Required'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-center rounded-md border border-dashed border-border bg-white p-4">
                    {activePhotoDoc && docPreviews[activePhotoDoc.publicId] ? (
                      <img
                        src={docPreviews[activePhotoDoc.publicId]}
                        alt="Student passport photograph"
                        className="h-44 w-36 rounded border border-border object-cover shadow-xs"
                      />
                    ) : (
                      <div className="flex h-44 w-36 flex-col items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-foreground-muted">
                        <Camera className="mb-1.5 h-6 w-6 text-slate-400" />
                        <span>Passport Photo</span>
                        <span className="text-[11px]">35mm × 45mm</span>
                      </div>
                    )}
                  </div>

                  {activePhotoDoc && (
                    <p className="text-xs text-foreground-muted">
                      {activePhotoDoc.originalFileName} ·{' '}
                      {(activePhotoDoc.fileSizeBytes / 1024).toFixed(1)} KB (Compressed · v
                      {activePhotoDoc.versionNumber})
                    </p>
                  )}
                </div>

                {!isLocked && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        handleSelectImageForCrop('PHOTO', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      <Crop className="h-4 w-4" />
                      {activePhotoDoc ? 'Replace & Crop Photo' : 'Select & Crop Photo'}
                    </Button>
                    {activePhotoDoc && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-status-danger"
                        loading={removeDocMut.isPending}
                        onClick={() => removeDocMut.mutate(activePhotoDoc.publicId)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Student Signature */}
              <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-slate-50/50 p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <PenTool className="h-4 w-4 text-primary" />
                        Student Signature
                      </h3>
                      <p className="mt-0.5 text-xs text-foreground-muted">
                        Standard signature size (3:1) · Image only · Max 5 MB
                      </p>
                    </div>
                    <Badge variant={activeSignatureDoc ? 'success' : 'warning'}>
                      {activeSignatureDoc ? 'Uploaded' : 'Required'}
                    </Badge>
                  </div>

                  <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-border bg-white p-4">
                    {activeSignatureDoc && docPreviews[activeSignatureDoc.publicId] ? (
                      <img
                        src={docPreviews[activeSignatureDoc.publicId]}
                        alt="Student signature"
                        className="h-24 w-72 max-w-full rounded border border-border object-contain bg-white shadow-xs"
                      />
                    ) : (
                      <div className="flex h-24 w-72 max-w-full flex-col items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-foreground-muted">
                        <PenTool className="mb-1 h-5 w-5 text-slate-400" />
                        <span>Student Signature</span>
                        <span className="text-[11px]">Standard 3:1 Box</span>
                      </div>
                    )}
                  </div>

                  {activeSignatureDoc && (
                    <p className="text-xs text-foreground-muted">
                      {activeSignatureDoc.originalFileName} ·{' '}
                      {(activeSignatureDoc.fileSizeBytes / 1024).toFixed(1)} KB (Compressed · v
                      {activeSignatureDoc.versionNumber})
                    </p>
                  )}
                </div>

                {!isLocked && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={signatureInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        handleSelectImageForCrop('SIGNATURE', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => signatureInputRef.current?.click()}
                    >
                      <Crop className="h-4 w-4" />
                      {activeSignatureDoc
                        ? 'Replace & Crop Signature'
                        : 'Select & Crop Signature'}
                    </Button>
                    {activeSignatureDoc && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-status-danger"
                        loading={removeDocMut.isPending}
                        onClick={() => removeDocMut.mutate(activeSignatureDoc.publicId)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {!isLocked && (
              <div className="flex justify-end">
                <Button onClick={() => setStep('options')}>
                  Continue to Option Selection
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 7: Option Selection (Eligible College & Course Preferences with Priority Order) */}
      {step === 'options' && (() => {
        const offerings = eligibleCollegeCoursesQuery.data?.offerings || [];
        const hasAcademicMarks = Boolean(app.academicRecord?.subjectMarks?.length);

        // Unique colleges offering at least one eligible course
        const collegeMap = new Map<
          string,
          {
            college: EligibleCollegeCourseOffering['college'];
            offerings: EligibleCollegeCourseOffering[];
          }
        >();
        // Unique eligible courses offered by at least one college
        const courseMap = new Map<
          string,
          {
            course: EligibleCollegeCourseOffering['course'];
            offerings: EligibleCollegeCourseOffering[];
          }
        >();

        for (const off of offerings) {
          const cEntry = collegeMap.get(off.college.publicId);
          if (cEntry) cEntry.offerings.push(off);
          else collegeMap.set(off.college.publicId, { college: off.college, offerings: [off] });

          const pEntry = courseMap.get(off.course.publicId);
          if (pEntry) pEntry.offerings.push(off);
          else courseMap.set(off.course.publicId, { course: off.course, offerings: [off] });
        }

        const allColleges = Array.from(collegeMap.values()).sort((a, b) =>
          a.college.name.localeCompare(b.college.name),
        );
        const allCourses = Array.from(courseMap.values()).sort((a, b) =>
          a.course.programmeName.localeCompare(b.course.programmeName),
        );

        const collegeSelectOptions = allColleges.map(({ college, offerings: list }) => ({
          value: college.publicId,
          label: college.name,
          sublabel: `${college.collegeCode} · ${college.district}${college.taluk ? `, ${college.taluk}` : ''} · ${list.length} eligible course${list.length === 1 ? '' : 's'}`,
          searchText: `${college.collegeCode} ${college.district} ${college.taluk || ''}`,
        }));

        const courseSelectOptions = allCourses.map(({ course, offerings: list }) => ({
          value: course.publicId,
          label: course.programmeName,
          sublabel: `${course.programmeCode} · ${course.programmeLevel} · ${list.length} offering college${list.length === 1 ? '' : 's'}`,
          searchText: `${course.programmeCode} ${course.programmeLevel}`,
        }));

        const selectedCollegeGroup = selectedCollegePublicId
          ? collegeMap.get(selectedCollegePublicId)
          : undefined;
        const selectedCourseGroup = selectedCoursePublicId
          ? courseMap.get(selectedCoursePublicId)
          : undefined;

        const priorityByCcId = new Map(
          selectedOptions.map((o, idx) => [o.collegeCoursePublicId, idx + 1]),
        );

        return (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <ListOrdered className="h-4 w-4 text-primary" />
                      Option Selection (College &amp; Eligible Courses)
                    </CardTitle>
                    <CardDescription>
                      Only courses you are eligible for (based on your saved marks) are
                      listed. Search by College or by Course to add options and arrange
                      your priority order.
                    </CardDescription>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        optionBrowseMode === 'BY_COLLEGE' ? 'primary' : 'outline'
                      }
                      onClick={() => setOptionBrowseMode('BY_COLLEGE')}
                    >
                      <Building2 className="h-4 w-4" />
                      By College
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        optionBrowseMode === 'BY_COURSE' ? 'primary' : 'outline'
                      }
                      onClick={() => setOptionBrowseMode('BY_COURSE')}
                    >
                      <GraduationCap className="h-4 w-4" />
                      By Course
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {!hasAcademicMarks ? (
                  <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      Please complete Step 3 (Qualifying Exam) and Step 4 (Subject Marks)
                      first so eligible courses can be loaded for option selection.
                    </span>
                  </div>
                ) : eligibleCollegeCoursesQuery.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : eligibleCollegeCoursesQuery.isError ? (
                  <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-status-danger">
                    {extractErrorMessage(
                      eligibleCollegeCoursesQuery.error,
                      'Unable to load eligible college courses.',
                    )}
                  </div>
                ) : offerings.length === 0 ? (
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    No active college-course offerings were found for your eligible
                    courses yet.
                  </div>
                ) : optionBrowseMode === 'BY_COLLEGE' ? (
                  <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <SearchableSelect
                        label={`Search & Select College (${collegeSelectOptions.length})`}
                        placeholder="Type college name, code, or district..."
                        emptyText="No matching college found."
                        options={collegeSelectOptions}
                        value={selectedCollegePublicId}
                        onChange={(val) => {
                          setSelectedCollegePublicId(val);
                          setSelectedOfferingForCollege('');
                        }}
                        disabled={isOptionsLocked}
                      />
                    </div>
                    <div className="md:col-span-5">
                      <SearchableSelect
                        label={`Select Eligible Course (${
                          selectedCollegeGroup
                            ? selectedCollegeGroup.offerings.filter(
                                (o) => !priorityByCcId.has(o.collegeCoursePublicId),
                              ).length
                            : 0
                        })`}
                        placeholder={
                          selectedCollegeGroup
                            ? 'Search & select eligible course...'
                            : 'Select a college first...'
                        }
                        emptyText={
                          selectedCollegeGroup
                            ? 'All eligible courses for this college are already added.'
                            : 'Select a college first.'
                        }
                        options={
                          selectedCollegeGroup
                            ? selectedCollegeGroup.offerings
                                .filter(
                                  (o) => !priorityByCcId.has(o.collegeCoursePublicId),
                                )
                                .map((off) => ({
                                  value: off.collegeCoursePublicId,
                                  label: off.course.programmeName,
                                  sublabel: `${off.course.programmeCode} · ${off.course.programmeLevel}`,
                                  searchText: `${off.course.programmeCode} ${off.course.programmeLevel}`,
                                }))
                            : []
                        }
                        value={selectedOfferingForCollege}
                        onChange={setSelectedOfferingForCollege}
                        disabled={isOptionsLocked || !selectedCollegeGroup}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Button
                        type="button"
                        className="h-10 w-full"
                        disabled={isOptionsLocked || !selectedOfferingForCollege}
                        onClick={() => {
                          const match = selectedCollegeGroup?.offerings.find(
                            (o) =>
                              o.collegeCoursePublicId === selectedOfferingForCollege,
                          );
                          if (match) {
                            addOptionPreference(match);
                            setSelectedOfferingForCollege('');
                          }
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Add Option
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <SearchableSelect
                        label={`Search & Select Eligible Course (${courseSelectOptions.length})`}
                        placeholder="Type eligible course name or code..."
                        emptyText="No matching eligible course found."
                        options={courseSelectOptions}
                        value={selectedCoursePublicId}
                        onChange={(val) => {
                          setSelectedCoursePublicId(val);
                          setSelectedOfferingForCourse('');
                        }}
                        disabled={isOptionsLocked}
                      />
                    </div>
                    <div className="md:col-span-5">
                      <SearchableSelect
                        label={`Select Offering College (${
                          selectedCourseGroup
                            ? selectedCourseGroup.offerings.filter(
                                (o) => !priorityByCcId.has(o.collegeCoursePublicId),
                              ).length
                            : 0
                        })`}
                        placeholder={
                          selectedCourseGroup
                            ? 'Search & select offering college...'
                            : 'Select a course first...'
                        }
                        emptyText={
                          selectedCourseGroup
                            ? 'All offering colleges for this course are already added.'
                            : 'Select a course first.'
                        }
                        options={
                          selectedCourseGroup
                            ? selectedCourseGroup.offerings
                                .filter(
                                  (o) => !priorityByCcId.has(o.collegeCoursePublicId),
                                )
                                .map((off) => ({
                                  value: off.collegeCoursePublicId,
                                  label: off.college.name,
                                  sublabel: `${off.college.collegeCode} · ${off.college.district}${off.college.taluk ? `, ${off.college.taluk}` : ''}`,
                                  searchText: `${off.college.collegeCode} ${off.college.district} ${off.college.taluk || ''}`,
                                }))
                            : []
                        }
                        value={selectedOfferingForCourse}
                        onChange={setSelectedOfferingForCourse}
                        disabled={isOptionsLocked || !selectedCourseGroup}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Button
                        type="button"
                        className="h-10 w-full"
                        disabled={isOptionsLocked || !selectedOfferingForCourse}
                        onClick={() => {
                          const match = selectedCourseGroup?.offerings.find(
                            (o) =>
                              o.collegeCoursePublicId === selectedOfferingForCourse,
                          );
                          if (match) {
                            addOptionPreference(match);
                            setSelectedOfferingForCourse('');
                          }
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Add Option
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Selected Options & Priority Order */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>
                      Selected Options &amp; Priority Order ({selectedOptions.length})
                    </CardTitle>
                    <CardDescription>
                      Option #1 is your highest preference. Use the arrow buttons or
                      priority dropdown to change positions.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedOptions.length === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No options selected yet. Browse by College or by Course above and
                    click <strong>Add Option</strong>.
                  </p>
                ) : (
                  <div className="divide-y divide-border rounded-lg border border-border bg-surface">
                    {selectedOptions.map((opt, idx) => (
                      <div
                        key={opt.collegeCoursePublicId}
                        className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-start gap-3">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold tabular-nums text-white">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {opt.course.programmeName}{' '}
                              <span className="font-mono text-xs font-normal text-foreground-muted">
                                ({opt.course.programmeCode})
                              </span>
                            </p>
                            <p className="text-xs text-foreground-muted">
                              {opt.college.name} · {opt.college.district}
                            </p>
                          </div>
                        </div>

                        {!isOptionsLocked && (
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Priority for ${opt.course.programmeName}`}
                              value={idx + 1}
                              onChange={(e) =>
                                moveOptionPreference(idx, Number(e.target.value) - 1)
                              }
                              className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium tabular-nums"
                            >
                              {selectedOptions.map((_, posIdx) => (
                                <option key={posIdx} value={posIdx + 1}>
                                  Priority #{posIdx + 1}
                                </option>
                              ))}
                            </select>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={idx === 0}
                              onClick={() => moveOptionPreference(idx, idx - 1)}
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={idx === selectedOptions.length - 1}
                              onClick={() => moveOptionPreference(idx, idx + 1)}
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-status-danger"
                              onClick={() =>
                                removeOptionPreference(opt.collegeCoursePublicId)
                              }
                              title="Remove option"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!isOptionsLocked && (
                  <div className="flex justify-end">
                    <Button
                      onClick={() => saveOptionsMut.mutate()}
                      loading={saveOptionsMut.isPending}
                    >
                      Save Options &amp; Continue
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      <ImageCropModal
        open={Boolean(cropState)}
        file={cropState?.file ?? null}
        preset={cropState?.preset ?? 'PHOTO'}
        uploading={uploadDocMut.isPending}
        onCancel={() => setCropState(null)}
        onConfirm={(croppedFile) => {
          if (!cropState) return;
          uploadDocMut.mutate({
            documentCode: cropState.preset,
            file: croppedFile,
          });
        }}
      />

      {/* Step 7: Review & Submit */}
      {step === 'review' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondaryAccent" />
            <p>
              <strong>College &amp; Programme Preferences (Level 8) &amp; Fee Payment (Level 9):</strong>{' '}
              College/course preferences open in the next admission stage (Level 8). After submitting here, payment processing will be handled through the official Level 9 payment gateway.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Completeness &amp; Readiness Check</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {app.completeness.sections.map((sec) => (
                <div
                  key={sec.sectionCode}
                  className="flex items-start justify-between rounded-md border border-border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{sec.sectionLabel}</p>
                    {sec.missingItems.length > 0 && (
                      <ul className="mt-1 list-disc pl-4 text-xs text-status-danger">
                        {sec.missingItems.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <Badge variant={sec.completed ? 'success' : 'warning'}>
                    {sec.completed ? 'Complete' : 'Incomplete'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Eligible Courses Check (uses saved academic record & subject marks) */}
          <Card>
            <CardHeader>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    Eligible Courses Check
                  </CardTitle>
                  <CardDescription>
                    Check which FYUGP programmes you are eligible for based on your
                    saved qualifying exam details, subject marks, and claims.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={
                    !app.academicRecord ||
                    !app.academicRecord.subjectMarks?.length
                  }
                  loading={findEligibleCoursesMut.isPending}
                  onClick={() => findEligibleCoursesMut.mutate()}
                >
                  <Search className="h-4 w-4" />
                  Find Eligible Courses
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {!app.academicRecord || !app.academicRecord.subjectMarks?.length ? (
                <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    Complete Step 3 (Qualifying Exam) and Step 4 (Subject Marks)
                    first to check your eligible courses.
                  </span>
                </div>
              ) : (
                <>
                  {eligibleCoursesError && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-status-danger">
                      {eligibleCoursesError}
                    </div>
                  )}

                  {eligibleCoursesResult ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-muted">
                        <span>
                          Found{' '}
                          <strong className="text-foreground">
                            {eligibleCoursesResult.eligibleCourses.length}
                          </strong>{' '}
                          eligible programme(s) across{' '}
                          {eligibleCoursesResult.activeRulesEvaluated} active rule(s).
                        </span>
                        <span className="tabular-nums">
                          Checked: {formatDateTimeIST(eligibleCoursesResult.checkedAt)}
                        </span>
                      </div>

                      {eligibleCoursesResult.eligibleCourses.length === 0 ? (
                        <div className="rounded-md border border-border bg-slate-50 p-4 text-sm text-foreground-muted">
                          No matching eligible courses were found for your current
                          subject marks and qualifying details.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {eligibleCoursesResult.eligibleCourses.map((course) => (
                            <div
                              key={course.coursePublicId}
                              className="flex items-start justify-between gap-2 rounded-md border border-border bg-surface p-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {course.courseName}
                                </p>
                                <p className="mt-0.5 text-xs text-foreground-muted">
                                  <span className="font-mono">{course.courseCode}</span>{' '}
                                  · {course.programmeLevel}
                                </p>
                              </div>
                              <Badge variant="success">ELIGIBLE</Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-foreground-muted">
                      Click <strong>Find Eligible Courses</strong> to evaluate your
                      saved academic details against published university eligibility
                      rules.
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {(app.options || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListOrdered className="h-4 w-4 text-primary" />
                  Selected College &amp; Course Options ({app.options!.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="divide-y divide-border rounded-md border border-border text-sm">
                  {app.options!.map((opt) => (
                    <li
                      key={opt.publicId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {opt.priorityOrder}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">
                            {opt.course?.programmeName}{' '}
                            <span className="font-mono text-xs text-foreground-muted">
                              ({opt.course?.programmeCode})
                            </span>
                          </p>
                          <p className="text-xs text-foreground-muted">
                            {opt.college?.name} · {opt.college?.district}
                          </p>
                        </div>
                      </div>
                      <Badge variant="default">Priority #{opt.priorityOrder}</Badge>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Official Declaration &amp; Submission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border border-border bg-slate-50 p-4 text-xs leading-relaxed text-foreground">
                {app.declaration?.text}
              </div>

              {isLocked ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 text-status-success" />
                    <span>
                      Submitted on {formatDateTimeIST(app.submittedAt)}. Current status:{' '}
                      <strong>{app.status.replace(/_/g, ' ')}</strong> (Payment:{' '}
                      <strong>{app.paymentStatus}</strong>).
                    </span>
                  </div>
                  {app.paymentStatus !== 'PAID' &&
                    app.paymentStatus !== 'NOT_REQUIRED' && (
                      <div className="flex justify-end">
                        <Button onClick={() => setStep('payment')}>
                          <CreditCard className="h-4 w-4" />
                          Proceed to Fee Payment (SBI ePay)
                        </Button>
                      </div>
                    )}
                </div>
              ) : (
                <>
                  <label className="flex items-start gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={declarationAccepted}
                      onChange={(e) => setDeclarationAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4"
                    />
                    <span>
                      I accept the official declaration ({app.declaration?.version || 'v1.0'}) and confirm that submitted details will be locked.
                    </span>
                  </label>

                  {!app.completeness.readyForSubmission && (
                    <div className="flex items-center gap-2 text-xs text-status-danger">
                      <AlertCircle className="h-4 w-4" />
                      Complete all required sections above before submitting.
                    </div>
                  )}

                  <Button
                    size="lg"
                    disabled={
                      !declarationAccepted || !app.completeness.readyForSubmission
                    }
                    onClick={() => setConfirmSubmitOpen(true)}
                  >
                    Submit Application
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 9: Fee Payment (SBI ePay — Temporary Dummy Mode) */}
      {step === 'payment' && (() => {
        const summary = paymentSummaryQuery.data;
        const latestSuccessPayment =
          summary?.payments.find((p) => p.status === 'SUCCESS') ||
          (app.payments || []).find((p) => p.status === 'SUCCESS') ||
          null;
        const isPaid =
          app.paymentStatus === 'PAID' || Boolean(latestSuccessPayment);
        const amountInr = summary?.amountInr ?? 400;
        const feeCategory = summary?.feeCategory ?? 'GENERAL';

        return (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-primary" />
                      Application Fee Payment (SBI ePay)
                    </CardTitle>
                    <CardDescription>
                      Temporary Dummy Payment Mode — simulates SBI ePay directly in this
                      portal without redirecting to external payment apps and stores full
                      SBI-format transaction data.
                    </CardDescription>
                  </div>
                  <Badge variant="accent">SBI ePay · DUMMY MODE</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {paymentSummaryQuery.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : (
                  <>
                    {/* Fee Summary */}
                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-slate-50 p-4 text-sm sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-foreground-muted">Application No.</p>
                        <p className="font-mono font-semibold text-foreground">
                          {app.applicationNumber}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-foreground-muted">Fee Category</p>
                        <p className="font-medium text-foreground">
                          {feeCategory === 'SC_ST'
                            ? 'SC / ST Concessional'
                            : 'General / SEBC / EWS'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-foreground-muted">Payable Amount</p>
                        <p className="text-base font-bold tabular-nums text-primary">
                          ₹{amountInr.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-foreground-muted">Payment Status</p>
                        <Badge variant={isPaid ? 'success' : 'warning'} className="mt-0.5">
                          {isPaid ? 'PAID' : app.paymentStatus}
                        </Badge>
                      </div>
                    </div>

                    {isPaid && latestSuccessPayment ? (
                      <div className="space-y-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <CheckCircle2 className="h-6 w-6 text-status-success" />
                            <div>
                              <h3 className="text-base font-semibold text-emerald-950">
                                Payment Successful
                              </h3>
                              <p className="text-xs text-emerald-800">
                                Your FYUGP admission application is now complete.
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                          >
                            <Printer className="h-4 w-4" />
                            Print Receipt
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 rounded-md border border-emerald-200 bg-white p-4 text-xs sm:grid-cols-2">
                          <div>
                            <p className="text-foreground-muted">Receipt Number</p>
                            <p className="font-mono font-semibold text-foreground">
                              {latestSuccessPayment.receiptNumber}
                            </p>
                          </div>
                          <div>
                            <p className="text-foreground-muted">Merchant Order No.</p>
                            <p className="font-mono font-medium text-foreground">
                              {latestSuccessPayment.merchantOrderNo}
                            </p>
                          </div>
                          <div>
                            <p className="text-foreground-muted">SBI Bank Reference (ATRN)</p>
                            <p className="font-mono font-medium text-foreground">
                              {latestSuccessPayment.bankReferenceNo}
                            </p>
                          </div>
                          <div>
                            <p className="text-foreground-muted">Payment Method</p>
                            <p className="font-medium text-foreground">
                              {latestSuccessPayment.paymentMethod.replace('_', ' ')} (
                              {latestSuccessPayment.paymentChannelDetail || 'SBI ePay'})
                            </p>
                          </div>
                          <div>
                            <p className="text-foreground-muted">Amount Paid</p>
                            <p className="font-semibold tabular-nums text-primary">
                              ₹{latestSuccessPayment.amountInr.toFixed(2)} INR
                            </p>
                          </div>
                          <div>
                            <p className="text-foreground-muted">Paid At</p>
                            <p className="tabular-nums text-foreground">
                              {formatDateTimeIST(latestSuccessPayment.paidAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <h3 className="mb-2.5 text-sm font-semibold text-foreground">
                            Choose Payment Method (Simulated SBI ePay — No External Redirect)
                          </h3>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {(
                              [
                                {
                                  id: 'UPI' as const,
                                  label: 'UPI',
                                  sub: 'GPay / PhonePe / BHIM',
                                  icon: Smartphone,
                                },
                                {
                                  id: 'NET_BANKING' as const,
                                  label: 'Net Banking',
                                  sub: 'SBI & Major Banks',
                                  icon: Landmark,
                                },
                                {
                                  id: 'DEBIT_CARD' as const,
                                  label: 'Debit Card',
                                  sub: 'RuPay / Visa / Master',
                                  icon: CreditCard,
                                },
                                {
                                  id: 'CREDIT_CARD' as const,
                                  label: 'Credit Card',
                                  sub: 'Visa / Mastercard',
                                  icon: CreditCard,
                                },
                              ] as const
                            ).map((m) => {
                              const Icon = m.icon;
                              const active = paymentMethod === m.id;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setPaymentMethod(m.id)}
                                  className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                                    active
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                      : 'border-border bg-surface hover:bg-slate-50'
                                  }`}
                                >
                                  <Icon
                                    className={`mb-1.5 h-4 w-4 ${
                                      active ? 'text-primary' : 'text-foreground-muted'
                                    }`}
                                  />
                                  <span className="text-sm font-semibold text-foreground">
                                    {m.label}
                                  </span>
                                  <span className="text-[11px] text-foreground-muted">
                                    {m.sub}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Method-specific dummy inputs */}
                        <div className="rounded-lg border border-border bg-slate-50/60 p-4">
                          {paymentMethod === 'UPI' && (
                            <div className="space-y-3">
                              <Input
                                label="UPI ID (Dummy / Test)"
                                placeholder="student@okaxis"
                                value={upiIdInput}
                                onChange={(e) => setUpiIdInput(e.target.value)}
                              />
                              <div className="flex flex-wrap gap-1.5">
                                {['student@sbi', 'student@okaxis', 'student@ybl', 'student@paytm'].map(
                                  (sample) => (
                                    <button
                                      key={sample}
                                      type="button"
                                      onClick={() => setUpiIdInput(sample)}
                                      className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[11px] text-foreground-muted hover:border-primary hover:text-primary"
                                    >
                                      {sample}
                                    </button>
                                  ),
                                )}
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'NET_BANKING' && (
                            <Select
                              label="Select Bank (SBI ePay)"
                              value={netBankingBank}
                              onChange={(e) => setNetBankingBank(e.target.value)}
                            >
                              <option value="State Bank of India (SBI)">
                                State Bank of India (SBI)
                              </option>
                              <option value="Federal Bank">Federal Bank</option>
                              <option value="Canara Bank">Canara Bank</option>
                              <option value="South Indian Bank">South Indian Bank</option>
                              <option value="HDFC Bank">HDFC Bank</option>
                              <option value="ICICI Bank">ICICI Bank</option>
                            </Select>
                          )}

                          {(paymentMethod === 'DEBIT_CARD' ||
                            paymentMethod === 'CREDIT_CARD') && (
                            <Input
                              label={`${
                                paymentMethod === 'DEBIT_CARD' ? 'Debit' : 'Credit'
                              } Card Last 4 Digits (Dummy Test)`}
                              maxLength={4}
                              placeholder="4242"
                              value={cardLast4Input}
                              onChange={(e) =>
                                setCardLast4Input(e.target.value.replace(/\D/g, ''))
                              }
                            />
                          )}
                        </div>

                        <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center">
                          <span className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                            Clicking Pay Now immediately records a successful SBI ePay
                            transaction in the database without leaving this page.
                          </span>
                          <Button
                            size="lg"
                            loading={dummyPayMut.isPending}
                            onClick={() => dummyPayMut.mutate()}
                          >
                            Pay ₹{amountInr.toFixed(2)} Now
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      <ConfirmDialog
        open={confirmSubmitOpen}
        title="Confirm Final Application Submission"
        description="Once submitted, your application details and marks will be locked. Proceed to submit?"
        confirmLabel="Submit Application"
        variant="accent"
        loading={submitMut.isPending}
        onConfirm={() => submitMut.mutate()}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </div>
  );
}
