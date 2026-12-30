import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  ListOrdered,
  Lock,
  MessageSquareText,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Unlock,
  UserPen,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  applicationsApi,
  type EligibleCollegeCourseOffering,
} from '../api/applications.api';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { usePortalControls } from '@/features/system-settings/api/system-settings.api';
import { formatDateTimeIST } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';

type ActiveServiceTab = 'reconsider' | 'options' | 'profile';

const PROFILE_FIELD_OPTIONS = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'dateOfBirth', label: 'Date of Birth (YYYY-MM-DD)' },
  { key: 'gender', label: 'Gender (MALE / FEMALE / OTHER)' },
  { key: 'nationality', label: 'Nationality' },
  { key: 'placeOfBirth', label: 'Place of Birth' },
  { key: 'alternateMobile', label: 'Alternate Mobile Number' },
  { key: 'guardianName', label: 'Guardian / Parent Name' },
  { key: 'guardianMobile', label: 'Guardian / Parent Mobile' },
] as const;

const RECONSIDER_CATEGORIES = [
  { value: 'MISSED_PREVIOUS_ALLOTMENT', label: 'Missed Previous Allotment Reporting' },
  { value: 'HIGHER_OPTION_RECONSIDERATION', label: 'Higher Option Reconsideration' },
  { value: 'FEE_OR_TECHNICAL_ISSUE', label: 'Fee / Technical Portal Issue' },
  { value: 'MEDICAL_OR_PERSONAL_EMERGENCY', label: 'Medical / Personal Emergency' },
  { value: 'OTHER_GENUINE_REASON', label: 'Other Genuine Reason' },
] as const;

function formatLabel(code?: string | null) {
  if (!code) return '—';
  return code
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'accent' | 'default' {
  if (['APPROVED', 'ISSUED', 'APPLIED'].includes(status)) return 'success';
  if (['REJECTED', 'REVOKED', 'EXPIRED'].includes(status)) return 'danger';
  if (['UNDER_REVIEW', 'MORE_INFO_REQUIRED'].includes(status)) return 'accent';
  return 'warning';
}

export function StudentCorrectionsPage() {
  const queryClient = useQueryClient();
  const portalControls = usePortalControls();
  const paymentSectionRef = React.useRef<HTMLDivElement | null>(null);
  const workspaceRef = React.useRef<HTMLDivElement | null>(null);

  const hubQuery = useQuery({
    queryKey: ['student', 'correction-hub'],
    queryFn: applicationsApi.getStudentCorrectionHub,
  });

  const refundsQuery = useQuery({
    queryKey: ['student', 'my-refunds'],
    queryFn: applicationsApi.listStudentRefunds,
  });

  const hub = hubQuery.data;
  const app = hub?.application || null;
  const isPaid = Boolean(hub?.correctionFee?.isPaid);
  const reconsiderEligible = Boolean(hub?.reconsiderEligibility?.eligible);
  const reconsiderIneligibleReason =
    hub?.reconsiderEligibility?.reason ||
    'Only available to students whose previous official allotment was cancelled due to non-joining.';
  const eligiblePayments = React.useMemo(
    () => refundsQuery.data?.eligiblePayments || [],
    [refundsQuery.data?.eligiblePayments],
  );
  const refundRequests = refundsQuery.data?.refundRequests || [];

  // Refund request form state
  const [selectedRefundPaymentKey, setSelectedRefundPaymentKey] = React.useState('');
  const [refundAmountInr, setRefundAmountInr] = React.useState('');
  const [refundReason, setRefundReason] = React.useState('');
  const [bankAccountHolder, setBankAccountHolder] = React.useState('');
  const [bankName, setBankName] = React.useState('');
  const [bankAccountNumber, setBankAccountNumber] = React.useState('');
  const [bankIfscCode, setBankIfscCode] = React.useState('');
  const [bankBranch, setBankBranch] = React.useState('');

  React.useEffect(() => {
    if (eligiblePayments.length > 0 && !selectedRefundPaymentKey) {
      const firstAvailable =
        eligiblePayments.find((p) => !p.alreadyRefundRequested) ||
        eligiblePayments[0];
      if (firstAvailable) {
        setSelectedRefundPaymentKey(
          `${firstAvailable.paymentSourceType}::${firstAvailable.paymentPublicId}`,
        );
        setRefundAmountInr(Number(firstAvailable.amountInr).toFixed(2));
      }
    }
  }, [eligiblePayments, selectedRefundPaymentKey]);

  const submitRefundMutation = useMutation({
    mutationFn: () => {
      const [paymentSourceType, paymentPublicId] =
        selectedRefundPaymentKey.split('::');
      return applicationsApi.submitStudentRefundRequest({
        paymentSourceType: paymentSourceType as
          | 'APPLICATION_FEE'
          | 'CORRECTION_FEE'
          | 'UNIVERSITY_ADMISSION_FEE',
        paymentPublicId,
        requestedAmountInr: refundAmountInr.trim(),
        reason: refundReason.trim(),
        bankAccountHolder: bankAccountHolder.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankIfscCode: bankIfscCode.trim().toUpperCase(),
        bankBranch: bankBranch.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Refund request submitted successfully. Admin will review and reply.');
      setRefundReason('');
      setBankAccountHolder('');
      setBankName('');
      setBankAccountNumber('');
      setBankIfscCode('');
      setBankBranch('');
      queryClient.invalidateQueries({ queryKey: ['student', 'my-refunds'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const [pageSection, setPageSection] = React.useState<'corrections' | 'refunds'>('corrections');
  const [activeTab, setActiveTab] = React.useState<ActiveServiceTab | null>(null);

  // Dummy payment state
  const [paymentMethod, setPaymentMethod] = React.useState<
    'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD'
  >('UPI');
  const [upiIdInput, setUpiIdInput] = React.useState('student@sbi');
  const [netBankingBank, setNetBankingBank] = React.useState('State Bank of India (SBI)');
  const [cardLast4Input, setCardLast4Input] = React.useState('4242');

  // Reconsider form state
  const [reconsiderCategory, setReconsiderCategory] = React.useState<string>(
    'MISSED_PREVIOUS_ALLOTMENT',
  );
  const [reconsiderReason, setReconsiderReason] = React.useState('');

  // Profile edit request form state
  const [profileField, setProfileField] = React.useState<string>('fullName');
  const [requestedValue, setRequestedValue] = React.useState('');
  const [profileExplanation, setProfileExplanation] = React.useState('');
  const [evidenceReference, setEvidenceReference] = React.useState('');

  // Option change state
  const [optionSearch, setOptionSearch] = React.useState('');
  const [selectedCollegeFilter, setSelectedCollegeFilter] = React.useState('');
  const [draftOptionIds, setDraftOptionIds] = React.useState<string[]>([]);
  const [optionsInitialized, setOptionsInitialized] = React.useState(false);

  const appDetailQuery = useQuery({
    queryKey: ['student', 'application', app?.publicId],
    queryFn: () => applicationsApi.getOwnApplication(app!.publicId),
    enabled: Boolean(app?.publicId && isPaid && activeTab === 'options'),
  });

  const eligibleOfferingsQuery = useQuery({
    queryKey: ['student', 'eligible-offerings', app?.publicId],
    queryFn: () => applicationsApi.getEligibleCollegeCourses(app!.publicId),
    enabled: Boolean(app?.publicId && isPaid && activeTab === 'options'),
  });

  React.useEffect(() => {
    if (appDetailQuery.data && !optionsInitialized) {
      const sorted = [...(appDetailQuery.data.options || [])].sort(
        (a, b) => a.priorityOrder - b.priorityOrder,
      );
      setDraftOptionIds(sorted.map((o) => o.collegeCoursePublicId));
      setOptionsInitialized(true);
    }
  }, [appDetailQuery.data, optionsInitialized]);

  const payMutation = useMutation({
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
      return applicationsApi.payStudentCorrectionFeeDummy({
        paymentMethod,
        paymentChannelDetail: detail,
      });
    },
    onSuccess: (res) => {
      toast.success(
        `Correction fee paid! Receipt ${res.receiptNumber || ''} generated. All 3 request services are now unlocked.`,
      );
      queryClient.invalidateQueries({ queryKey: ['student', 'correction-hub'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const reconsiderMutation = useMutation({
    mutationFn: () =>
      applicationsApi.submitStudentReconsiderRequest({
        missedReasonCategory: reconsiderCategory,
        reason: reconsiderReason.trim(),
      }),
    onSuccess: () => {
      toast.success('Reconsider request submitted to the university section.');
      setReconsiderReason('');
      queryClient.invalidateQueries({ queryKey: ['student', 'correction-hub'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const profileEditMutation = useMutation({
    mutationFn: () =>
      applicationsApi.submitStudentProfileCorrectionRequest({
        fieldName: profileField,
        requestedValue: requestedValue.trim(),
        explanation: profileExplanation.trim(),
        evidenceReference: evidenceReference.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Profile edit request submitted for section review.');
      setRequestedValue('');
      setProfileExplanation('');
      setEvidenceReference('');
      queryClient.invalidateQueries({ queryKey: ['student', 'correction-hub'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const saveOptionsMutation = useMutation({
    mutationFn: () =>
      applicationsApi.saveOptions(app!.publicId, {
        options: draftOptionIds.map((collegeCoursePublicId) => ({
          collegeCoursePublicId,
        })),
      }),
    onSuccess: () => {
      toast.success('Your college & course options have been updated.');
      queryClient.invalidateQueries({ queryKey: ['student', 'application', app?.publicId] });
      queryClient.invalidateQueries({ queryKey: ['student', 'my-options-index-marks'] });
      queryClient.invalidateQueries({ queryKey: ['student', 'correction-hub'] });
    },
    onError: (e) => toast.error(extractErrorMessage(e)),
  });

  const handleSelectService = (tab: ActiveServiceTab) => {
    if (tab === 'reconsider' && !reconsiderEligible) {
      toast.info(reconsiderIneligibleReason);
      return;
    }
    if (!isPaid) {
      toast.info(
        `Please pay the ₹${hub?.correctionFee.amountInr || '250.00'} Correction Fee first to unlock this service.`,
      );
      paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setActiveTab(tab);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const offerings = React.useMemo(
    () => eligibleOfferingsQuery.data?.offerings || [],
    [eligibleOfferingsQuery.data?.offerings],
  );
  const offeringMap = React.useMemo(() => {
    const map = new Map<string, EligibleCollegeCourseOffering>();
    for (const o of offerings) {
      map.set(o.collegeCoursePublicId, o);
    }
    return map;
  }, [offerings]);

  const collegeFilterList = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const o of offerings) {
      if (!map.has(o.college.publicId)) {
        map.set(o.college.publicId, `${o.college.name} (${o.college.district})`);
      }
    }
    return Array.from(map.entries())
      .map(([publicId, label]) => ({ publicId, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [offerings]);

  const deferredOptionSearch = React.useDeferredValue(optionSearch);
  const filteredOfferings = React.useMemo(() => {
    const q = deferredOptionSearch.trim().toLowerCase();
    return offerings.filter((o) => {
      if (selectedCollegeFilter && o.college.publicId !== selectedCollegeFilter) {
        return false;
      }
      if (q) {
        const hay = `${o.college.name} ${o.college.district} ${o.course.programmeName} ${o.course.programmeCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [offerings, selectedCollegeFilter, deferredOptionSearch]);

  const moveOption = (index: number, delta: -1 | 1) => {
    const next = [...draftOptionIds];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setDraftOptionIds(next);
  };

  const currentProfileValue =
    app?.profile?.[profileField as keyof typeof app.profile] || '—';

  const serviceCards: Array<{
    id: ActiveServiceTab;
    title: string;
    subtitle: string;
    icon: typeof RotateCcw;
    gradient: string;
    countBadge?: string;
  }> = [
    {
      id: 'reconsider',
      title: 'Reconsider Request',
      subtitle:
        'Apply for reconsideration in upcoming allotment rounds with reason and category.',
      icon: RotateCcw,
      gradient: 'from-amber-500 to-orange-600',
      countBadge:
        (hub?.reconsiderRequests.length || 0) > 0
          ? `${hub?.reconsiderRequests.length} submitted`
          : undefined,
    },
    {
      id: 'options',
      title: 'College & Course Option Change',
      subtitle:
        'Add, remove, or reorder your eligible college and course option preferences.',
      icon: ListOrdered,
      gradient: 'from-[#17324D] to-[#0F8B8D]',
    },
    {
      id: 'profile',
      title: 'Edit Profile Details Request',
      subtitle:
        'Submit a verified profile correction request (name, DOB, guardian, mobile, etc.).',
      icon: UserPen,
      gradient: 'from-violet-600 to-indigo-600',
      countBadge:
        (hub?.profileCorrectionRequests.length || 0) > 0
          ? `${hub?.profileCorrectionRequests.length} submitted`
          : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2438] via-[#17324D] to-[#124559] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#0F8B8D]/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-teal-200 ring-1 ring-white/15">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Post-Submission Services
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Correction Fee &amp; Student Requests
            </h1>
            <p className="max-w-xl text-xs text-slate-200/85 sm:text-sm">
              Pay the one-time university correction fee to unlock Reconsider
              Request, College &amp; Course Option Change, and Edit Profile
              Details Request.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
                isPaid
                  ? 'bg-emerald-400/20 text-emerald-100 ring-emerald-300/40'
                  : 'bg-amber-400/20 text-amber-100 ring-amber-300/40'
              }`}
            >
              {isPaid ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  Fee Paid · Services Unlocked
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Fee Pending · ₹{hub?.correctionFee.amountInr || '250.00'}
                </>
              )}
            </span>
            <Link to={ROUTE_PATHS.STUDENT_HOME}>
              <Button
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Clean 2-Tab Segmented Switch */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs sm:inline-grid sm:w-auto">
        <button
          type="button"
          onClick={() => setPageSection('corrections')}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
            pageSection === 'corrections'
              ? 'bg-gradient-to-r from-[#15314B] to-[#0F8B8D] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50 hover:text-foreground'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span className="truncate">Correction Fee &amp; 3 Requests</span>
        </button>
        <button
          type="button"
          onClick={() => setPageSection('refunds')}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
            pageSection === 'refunds'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50 hover:text-foreground'
          }`}
        >
          <Banknote className="h-4 w-4 shrink-0" />
          <span className="truncate">Fee Refund Request</span>
          {refundRequests.length > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                pageSection === 'refunds'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {refundRequests.length}
            </span>
          )}
        </button>
      </div>

      {hubQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          {pageSection === 'corrections' && (
            <div className="space-y-6">
          {hubQuery.isError && (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">
                    Could not load live correction fee status
                  </p>
                  <p className="mt-0.5 text-amber-900/90">
                    {extractErrorMessage(hubQuery.error)} — If you just updated
                    the server, please restart the backend and click Retry.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 bg-white"
                onClick={() => hubQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          )}

          {!hubQuery.isError && !app && (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-slate-800 sm:flex-row sm:items-center">
              <p>
                You have not started an admission application yet. Start an
                application from the Dashboard to pay the Correction Fee and
                submit requests.
              </p>
              <Link to={ROUTE_PATHS.STUDENT_HOME}>
                <Button type="button" variant="outline" size="sm" className="bg-white">
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          )}

          {/* Step 1: Correction Fee Payment Section (SBI e-Pay Temp Dummy Mode) */}
          <div ref={paymentSectionRef}>
            <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-5 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-white shadow-sm">
                      <Landmark className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold sm:text-lg">
                        Step 1: Correction Fee Payment (SBI e-Pay)
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs">
                        {app ? (
                          <>
                            Application <strong>{app.applicationNumber}</strong> ·{' '}
                          </>
                        ) : null}
                        One-time fee of{' '}
                        <strong>₹{hub?.correctionFee.amountInr || '250.00'} INR</strong>{' '}
                        unlocks all 3 correction &amp; request features below.
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="accent">SBI e-Pay · TEMP DUMMY MODE</Badge>
                    <Badge variant={isPaid ? 'success' : 'warning'}>
                      {isPaid ? 'PAID & UNLOCKED' : 'PAYMENT REQUIRED'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 p-4 sm:p-5">
                {isPaid && hub?.correctionFee.payment ? (
                  <div className="space-y-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-emerald-950">
                            Correction Fee Paid — All 3 Services Unlocked
                          </p>
                          <p className="text-xs text-emerald-800">
                            Choose any of the 3 request options below to submit
                            or update your details.
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg bg-white print:hidden"
                        onClick={() => window.print()}
                      >
                        <Printer className="h-4 w-4" />
                        Print Receipt
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200/80 bg-white p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Receipt Number
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {hub.correctionFee.payment.receiptNumber || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Merchant Order No.
                        </p>
                        <p className="mt-0.5 font-mono font-medium text-foreground">
                          {hub.correctionFee.payment.merchantOrderNo}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          SBI Bank Reference
                        </p>
                        <p className="mt-0.5 font-mono font-medium text-foreground">
                          {hub.correctionFee.payment.bankReferenceNo || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Amount Paid
                        </p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums text-primary">
                          ₹{Number(hub.correctionFee.payment.amountInr).toFixed(2)}{' '}
                          {hub.correctionFee.payment.currency}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Payment Mode
                        </p>
                        <p className="mt-0.5 font-medium text-foreground">
                          {hub.correctionFee.payment.paymentMethod}
                          {hub.correctionFee.payment.paymentChannelDetail
                            ? ` (${hub.correctionFee.payment.paymentChannelDetail})`
                            : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-foreground-muted">
                          Paid At
                        </p>
                        <p className="mt-0.5 tabular-nums text-foreground">
                          {hub.correctionFee.payment.paidAt
                            ? formatDateTimeIST(hub.correctionFee.payment.paidAt)
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Fee Summary */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          University Correction &amp; Request Processing Fee
                        </p>
                        <p className="text-xs text-foreground-muted">
                          Covers Reconsider Request, Option Change &amp; Profile
                          Edit Request
                        </p>
                      </div>
                      <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-base font-bold tabular-nums text-primary">
                        ₹{hub?.correctionFee.amountInr || '250.00'} INR
                      </span>
                    </div>

                    {/* Payment Method Selector */}
                    <div>
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Choose Payment Method (Simulated SBI e-Pay — No External App)
                      </p>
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
                              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                                active
                                  ? 'border-primary bg-primary/5 shadow-xs ring-1 ring-primary'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <div
                                className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                                  active
                                    ? 'bg-primary text-white'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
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

                    {/* Method-specific dummy details */}
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                      {paymentMethod === 'UPI' && (
                        <div className="space-y-2.5">
                          <Input
                            label="UPI ID (Dummy / Test)"
                            placeholder="student@sbi"
                            value={upiIdInput}
                            onChange={(e) => setUpiIdInput(e.target.value)}
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'student@sbi',
                              'student@okaxis',
                              'student@ybl',
                              'student@paytm',
                            ].map((sample) => (
                              <button
                                key={sample}
                                type="button"
                                onClick={() => setUpiIdInput(sample)}
                                className="rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] text-slate-600 transition hover:border-primary hover:text-primary"
                              >
                                {sample}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {paymentMethod === 'NET_BANKING' && (
                        <Select
                          label="Select Bank (SBI e-Pay)"
                          value={netBankingBank}
                          onChange={(e) => setNetBankingBank(e.target.value)}
                        >
                          <option value="State Bank of India (SBI)">
                            State Bank of India (SBI)
                          </option>
                          <option value="Federal Bank">Federal Bank</option>
                          <option value="Canara Bank">Canara Bank</option>
                          <option value="South Indian Bank">
                            South Indian Bank
                          </option>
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

                    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3.5 text-xs text-slate-700 sm:flex-row sm:items-center">
                      <span className="flex items-center gap-2 leading-relaxed">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                        Clicking Pay Now immediately records a verified SBI
                        e-Pay correction fee receipt and unlocks all 3 features
                        below without redirecting to any external app.
                      </span>
                      <Button
                        size="lg"
                        className="w-full shrink-0 rounded-xl sm:w-auto"
                        loading={payMutation.isPending}
                        onClick={() => payMutation.mutate()}
                      >
                        Pay ₹{hub?.correctionFee.amountInr || '250.00'} Now
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Step 2: The 3 Services (Always Visible, Clickable After Payment) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground sm:text-lg">
                  Step 2: Choose a Request Service
                </h2>
                <p className="text-xs text-foreground-muted">
                  {isPaid
                    ? 'Select any service below to open its form and manage your request.'
                    : 'All 3 services are shown below and will unlock immediately once you pay the Correction Fee above.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {serviceCards.map((card) => {
                const Icon = card.icon;
                const isClosedByAdmin =
                  (card.id === 'options' && !portalControls.studentOptionChangeAllowed) ||
                  (card.id === 'profile' &&
                    (!portalControls.studentProfileEditAllowed ||
                      !portalControls.studentCorrectionRequestAllowed)) ||
                  (card.id === 'reconsider' &&
                    !portalControls.studentCorrectionRequestAllowed);
                const isReconsiderBlocked =
                  card.id === 'reconsider' && !reconsiderEligible;
                const isDisabled = isClosedByAdmin || isReconsiderBlocked;
                const isClickable = isPaid && !isDisabled;
                const isSelected = isClickable && activeTab === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      if (isDisabled) return;
                      handleSelectService(card.id);
                    }}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                      isClosedByAdmin
                        ? 'cursor-not-allowed border-red-200/80 bg-red-50/40 opacity-80'
                        : isReconsiderBlocked
                          ? 'cursor-not-allowed border-slate-200/70 bg-slate-100/80 opacity-60'
                          : !isPaid
                            ? 'cursor-not-allowed border-slate-200/80 bg-slate-50/70 opacity-85 hover:border-amber-300'
                            : isSelected
                              ? 'border-primary bg-primary/[0.03] shadow-md ring-2 ring-primary/25'
                              : 'border-slate-200/80 bg-white shadow-xs hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs ${card.gradient} ${
                            !isClickable ? 'opacity-65 grayscale-[25%]' : ''
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        {isClosedByAdmin ? (
                          <Badge variant="danger">
                            <Lock className="mr-1 h-3 w-3" />
                            Closed by Admin
                          </Badge>
                        ) : isReconsiderBlocked ? (
                          <Badge variant="muted">
                            <Lock className="mr-1 h-3 w-3" />
                            Not Eligible
                          </Badge>
                        ) : isPaid ? (
                          <Badge variant={isSelected ? 'accent' : 'success'}>
                            <Unlock className="mr-1 h-3 w-3" />
                            {isSelected ? 'Open' : 'Unlocked'}
                          </Badge>
                        ) : (
                          <Badge variant="warning">
                            <Lock className="mr-1 h-3 w-3" />
                            Pay Fee First
                          </Badge>
                        )}
                      </div>

                      <p className="mt-4 text-sm font-bold text-foreground">
                        {card.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
                        {isReconsiderBlocked
                          ? 'Only for students who got a previous allotment, did not join, and were skipped in the next allotment.'
                          : card.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold">
                      <span
                        className={
                          isDisabled
                            ? 'text-slate-400'
                            : isPaid
                              ? 'text-primary'
                              : 'text-amber-700'
                        }
                      >
                        {isClosedByAdmin
                          ? 'Closed by Admin'
                          : isReconsiderBlocked
                            ? 'Not Applicable'
                            : isPaid
                              ? isSelected
                                ? 'Currently Selected'
                                : 'Click to Open →'
                              : 'Locked Until Paid'}
                      </span>
                      {card.countBadge && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {card.countBadge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Service Workspace (Visible After Payment & Card Selection) */}
          {isPaid && activeTab && (
            <div ref={workspaceRef}>
              {/* 1. RECONSIDER REQUEST PANEL */}
              {activeTab === 'reconsider' && (
                <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
                  <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-amber-50/70 to-white px-5 py-4">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                      <RotateCcw className="h-4 w-4 text-amber-600" />
                      Reconsider Request Option
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Submit a reconsideration memo request to the university
                      admission section for upcoming allotment rounds.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5 p-4 sm:p-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Select
                        label="Reason Category"
                        value={reconsiderCategory}
                        onChange={(e) => setReconsiderCategory(e.target.value)}
                      >
                        {RECONSIDER_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-foreground">
                        Detailed Reason for Reconsideration
                      </label>
                      <textarea
                        rows={3}
                        value={reconsiderReason}
                        onChange={(e) => setReconsiderReason(e.target.value)}
                        placeholder="Explain clearly why you are requesting reconsideration for the next allotment round..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-foreground shadow-2xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        loading={reconsiderMutation.isPending}
                        disabled={reconsiderReason.trim().length < 10}
                        onClick={() => reconsiderMutation.mutate()}
                      >
                        <Send className="h-4 w-4" />
                        Submit Reconsider Request
                      </Button>
                    </div>

                    {/* Submitted Reconsider Requests */}
                    {(hub?.reconsiderRequests.length || 0) > 0 && (
                      <div className="space-y-2.5 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Your Reconsider Requests ({hub?.reconsiderRequests.length})
                        </p>
                        <div className="space-y-2">
                          {hub!.reconsiderRequests.map((r) => (
                            <div
                              key={r.publicId}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-foreground">
                                  {r.memoNumber} · {formatLabel(r.missedReasonCategory)}
                                </span>
                                <Badge variant={statusVariant(r.status)}>
                                  {formatLabel(r.status)}
                                </Badge>
                              </div>
                              <p className="mt-1.5 text-slate-700">{r.reason}</p>
                              {r.decisionRemarks && (
                                <p className="mt-1 text-primary">
                                  <strong>Section Remarks: </strong>
                                  {r.decisionRemarks}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] tabular-nums text-foreground-muted">
                                Submitted {formatDateTimeIST(r.createdAt)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* 2. COLLEGE & COURSE OPTION CHANGE PANEL */}
              {activeTab === 'options' && (
                <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
                  <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-teal-50/70 to-white px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base font-bold">
                          <ListOrdered className="h-4 w-4 text-primary" />
                          College &amp; Course Option Change
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Add eligible college-course options, reorder priorities,
                          and save your updated preferences.
                        </CardDescription>
                      </div>
                      <Button
                        size="sm"
                        loading={saveOptionsMutation.isPending}
                        onClick={() => saveOptionsMutation.mutate()}
                      >
                        <Save className="h-4 w-4" />
                        Save Updated Options ({draftOptionIds.length})
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5 p-4 sm:p-5">
                    {eligibleOfferingsQuery.isLoading || appDetailQuery.isLoading ? (
                      <Skeleton className="h-48 w-full rounded-xl" />
                    ) : (
                      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        {/* Left: Browse & Add Eligible Offerings */}
                        <div className="space-y-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Available Eligible College &amp; Course Offerings (
                            {filteredOfferings.length})
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="relative">
                              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                              <input
                                type="search"
                                value={optionSearch}
                                onChange={(e) => setOptionSearch(e.target.value)}
                                placeholder="Search college or course..."
                                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                              />
                            </div>
                            <select
                              value={selectedCollegeFilter}
                              onChange={(e) =>
                                setSelectedCollegeFilter(e.target.value)
                              }
                              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            >
                              <option value="">All Colleges</option>
                              {collegeFilterList.map((c) => (
                                <option key={c.publicId} value={c.publicId}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                            {filteredOfferings.length === 0 ? (
                              <p className="p-4 text-center text-xs text-foreground-muted">
                                No eligible offerings match your search.
                              </p>
                            ) : (
                              filteredOfferings.map((o) => {
                                const alreadyAdded = draftOptionIds.includes(
                                  o.collegeCoursePublicId,
                                );
                                return (
                                  <div
                                    key={o.collegeCoursePublicId}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate font-semibold text-foreground">
                                        {o.course.programmeName}{' '}
                                        <span className="font-mono text-[11px] font-normal text-foreground-muted">
                                          ({o.course.programmeCode})
                                        </span>
                                      </p>
                                      <p className="truncate text-[11px] text-foreground-muted">
                                        {o.college.name} · {o.college.district}
                                      </p>
                                    </div>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant={alreadyAdded ? 'outline' : 'secondary'}
                                      disabled={alreadyAdded}
                                      onClick={() =>
                                        setDraftOptionIds((prev) => [
                                          ...prev,
                                          o.collegeCoursePublicId,
                                        ])
                                      }
                                    >
                                      {alreadyAdded ? (
                                        'Added'
                                      ) : (
                                        <>
                                          <Plus className="h-3.5 w-3.5" />
                                          Add
                                        </>
                                      )}
                                    </Button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* Right: Selected Options Priority Order */}
                        <div className="space-y-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Your Priority-Ordered Options ({draftOptionIds.length})
                          </p>
                          <div className="max-h-[430px] space-y-2 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
                            {draftOptionIds.length === 0 ? (
                              <p className="p-6 text-center text-xs text-foreground-muted">
                                No options selected yet. Add eligible courses from
                                the left.
                              </p>
                            ) : (
                              draftOptionIds.map((ccId, idx) => {
                                const found = offeringMap.get(ccId);
                                const fallback = (
                                  appDetailQuery.data?.options || []
                                ).find((x) => x.collegeCoursePublicId === ccId);
                                const courseName =
                                  found?.course.programmeName ||
                                  fallback?.course?.programmeName ||
                                  ccId;
                                const collegeName =
                                  found?.college.name ||
                                  fallback?.college?.name ||
                                  'College';
                                return (
                                  <div
                                    key={ccId}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs shadow-2xs"
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#17324D] to-[#0F8B8D] text-[11px] font-bold tabular-nums text-white">
                                        {idx + 1}
                                      </span>
                                      <div className="min-w-0">
                                        <p className="truncate font-semibold text-foreground">
                                          {courseName}
                                        </p>
                                        <p className="truncate text-[11px] text-foreground-muted">
                                          {collegeName}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => moveOption(idx, -1)}
                                        className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                        title="Move Up"
                                      >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          idx === draftOptionIds.length - 1
                                        }
                                        onClick={() => moveOption(idx, 1)}
                                        className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                        title="Move Down"
                                      >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftOptionIds((prev) =>
                                            prev.filter((id) => id !== ccId),
                                          )
                                        }
                                        className="rounded-md border border-red-200 p-1 text-red-600 hover:bg-red-50"
                                        title="Remove Option"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* 3. EDIT PROFILE DETAILS REQUEST PANEL */}
              {activeTab === 'profile' && (
                <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
                  <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-violet-50/70 to-white px-5 py-4">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                      <UserPen className="h-4 w-4 text-violet-600" />
                      Edit Profile Details Request
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Submit a controlled profile correction request. Once
                      approved by the university section, your profile will be
                      updated automatically.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5 p-4 sm:p-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Select
                        label="Profile Field to Correct"
                        value={profileField}
                        onChange={(e) => setProfileField(e.target.value)}
                      >
                        {PROFILE_FIELD_OPTIONS.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Current Value on Record"
                        value={currentProfileValue}
                        disabled
                      />
                      <Input
                        label="Requested New Value"
                        placeholder="Enter the exact corrected value"
                        value={requestedValue}
                        onChange={(e) => setRequestedValue(e.target.value)}
                      />
                      <Input
                        label="Supporting Evidence / Certificate Reference (Optional)"
                        placeholder="e.g., SSLC Certificate No. / Aadhaar Ref"
                        value={evidenceReference}
                        onChange={(e) => setEvidenceReference(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-foreground">
                        Explanation / Reason for Change
                      </label>
                      <textarea
                        rows={3}
                        value={profileExplanation}
                        onChange={(e) => setProfileExplanation(e.target.value)}
                        placeholder="Explain why this profile field needs to be corrected..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-foreground shadow-2xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        loading={profileEditMutation.isPending}
                        disabled={
                          !requestedValue.trim() ||
                          profileExplanation.trim().length < 5
                        }
                        onClick={() => profileEditMutation.mutate()}
                      >
                        <Send className="h-4 w-4" />
                        Submit Profile Edit Request
                      </Button>
                    </div>

                    {/* Submitted Profile Correction Requests */}
                    {(hub?.profileCorrectionRequests.length || 0) > 0 && (
                      <div className="space-y-2.5 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Your Profile Edit Requests (
                          {hub?.profileCorrectionRequests.length})
                        </p>
                        <div className="space-y-2">
                          {hub!.profileCorrectionRequests.map((c) => (
                            <div
                              key={c.publicId}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-foreground">
                                  {c.requestNumber} ·{' '}
                                  {PROFILE_FIELD_OPTIONS.find(
                                    (f) => f.key === c.fieldName,
                                  )?.label || c.fieldName}
                                </span>
                                <Badge variant={statusVariant(c.status)}>
                                  {formatLabel(c.status)}
                                </Badge>
                              </div>
                              <p className="mt-1.5 text-slate-700">
                                <span className="text-foreground-muted line-through">
                                  {c.existingValue || '—'}
                                </span>{' '}
                                →{' '}
                                <strong className="text-primary">
                                  {c.requestedValue}
                                </strong>
                              </p>
                              <p className="mt-1 text-slate-600">
                                {c.explanation}
                              </p>
                              {c.decisionRemarks && (
                                <p className="mt-1 text-primary">
                                  <strong>Section Remarks: </strong>
                                  {c.decisionRemarks}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] tabular-nums text-foreground-muted">
                                Submitted {formatDateTimeIST(c.createdAt)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
            </div>
          )}

          {/* Fee Refund Request Section (Tab 2) */}
          {pageSection === 'refunds' && (
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/60 px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold sm:text-lg">
                      Fee Refund Request
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs">
                      Select any paid fee (Application Fee, Correction Fee, or
                      University Admission Fee), enter your bank account details
                      and reason, and track admin status &amp; replies.
                    </CardDescription>
                  </div>
                </div>
                {refundRequests.length > 0 && (
                  <Badge variant="accent">
                    {refundRequests.length} Request
                    {refundRequests.length === 1 ? '' : 's'}
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 p-4 sm:p-5">
              {eligiblePayments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center text-xs text-foreground-muted">
                  No completed fee payments found yet. Once you pay an
                  Application Fee, Correction Fee, or University Admission Fee,
                  you can request a refund here.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                      label="Select Paid Payment to Refund"
                      value={selectedRefundPaymentKey}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedRefundPaymentKey(val);
                        const [, pid] = val.split('::');
                        const found = eligiblePayments.find(
                          (p) => p.paymentPublicId === pid,
                        );
                        if (found) {
                          setRefundAmountInr(Number(found.amountInr).toFixed(2));
                        }
                      }}
                    >
                      {eligiblePayments.map((p) => {
                        const key = `${p.paymentSourceType}::${p.paymentPublicId}`;
                        return (
                          <option
                            key={key}
                            value={key}
                            disabled={p.alreadyRefundRequested}
                          >
                            {p.label} — ₹{Number(p.amountInr).toFixed(2)}
                            {p.alreadyRefundRequested
                              ? ' (Refund Already Requested)'
                              : ''}
                          </option>
                        );
                      })}
                    </Select>

                    <Input
                      label="Requested Refund Amount (INR)"
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="e.g., 250.00"
                      value={refundAmountInr}
                      onChange={(e) => setRefundAmountInr(e.target.value)}
                    />
                  </div>

                  {/* Bank Details Box */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Bank Account Details for Refund Credit
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Input
                        label="Account Holder Name"
                        placeholder="As per bank passbook"
                        value={bankAccountHolder}
                        onChange={(e) => setBankAccountHolder(e.target.value)}
                      />
                      <Input
                        label="Bank Name"
                        placeholder="e.g., State Bank of India"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                      />
                      <Input
                        label="Account Number"
                        placeholder="Enter bank account number"
                        value={bankAccountNumber}
                        onChange={(e) =>
                          setBankAccountNumber(e.target.value.replace(/\s/g, ''))
                        }
                      />
                      <Input
                        label="IFSC Code"
                        placeholder="e.g., SBIN0001234"
                        maxLength={11}
                        value={bankIfscCode}
                        onChange={(e) =>
                          setBankIfscCode(e.target.value.toUpperCase())
                        }
                      />
                      <Input
                        label="Branch Name (Optional)"
                        placeholder="e.g., Kannur Main Branch"
                        value={bankBranch}
                        onChange={(e) => setBankBranch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-foreground">
                      Reason for Refund Request
                    </label>
                    <textarea
                      rows={3}
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Explain why you are requesting this refund (e.g., duplicate payment, admission withdrawal, seat cancellation)..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-foreground shadow-2xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      loading={submitRefundMutation.isPending}
                      disabled={
                        !selectedRefundPaymentKey ||
                        !refundAmountInr.trim() ||
                        !bankAccountHolder.trim() ||
                        !bankName.trim() ||
                        !bankAccountNumber.trim() ||
                        !bankIfscCode.trim() ||
                        refundReason.trim().length < 5
                      }
                      onClick={() => submitRefundMutation.mutate()}
                    >
                      <Send className="h-4 w-4" />
                      Submit Refund Request
                    </Button>
                  </div>
                </div>
              )}

              {/* Student Refund History with Live Status & Admin Reply */}
              {refundRequests.length > 0 && (
                <div className="space-y-2.5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Your Refund Requests &amp; Admin Replies ({refundRequests.length})
                  </p>
                  <div className="space-y-3">
                    {refundRequests.map((r) => (
                      <div
                        key={r.publicId}
                        className="rounded-xl border border-slate-200/80 bg-white p-4 text-xs shadow-2xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-semibold text-foreground">
                              {r.refundReference}
                            </span>{' '}
                            ·{' '}
                            <span className="font-semibold text-primary">
                              {r.paymentLabel}
                            </span>
                          </div>
                          <Badge
                            variant={
                              r.status === 'RECONCILED_SUCCESS' ||
                              r.status === 'APPROVED'
                                ? 'success'
                                : r.status === 'REJECTED' ||
                                    r.status === 'FAILED'
                                  ? 'danger'
                                  : r.status === 'CLARIFICATION_REQUIRED' ||
                                      r.status === 'UNDER_REVIEW' ||
                                      r.status === 'INITIATED'
                                    ? 'accent'
                                    : 'warning'
                            }
                          >
                            {formatLabel(r.status)}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
                          <span>
                            Requested:{' '}
                            <strong className="tabular-nums text-foreground">
                              ₹{Number(r.requestedAmountInr).toFixed(2)}
                            </strong>
                          </span>
                          {r.approvedAmountInr && (
                            <span>
                              Approved:{' '}
                              <strong className="tabular-nums text-emerald-700">
                                ₹{Number(r.approvedAmountInr).toFixed(2)}
                              </strong>
                            </span>
                          )}
                          {r.financeOrGatewayReference && (
                            <span className="font-mono">
                              UTR/Ref: {r.financeOrGatewayReference}
                            </span>
                          )}
                        </div>

                        <p className="text-slate-700">
                          <span className="font-semibold text-foreground">
                            Reason:{' '}
                          </span>
                          {r.reason}
                        </p>

                        {r.bankDetails && (
                          <p className="text-[11px] text-slate-600">
                            <span className="font-semibold text-slate-700">
                              Bank:{' '}
                            </span>
                            {r.bankDetails.accountHolder} · {r.bankDetails.bankName}{' '}
                            · A/C{' '}
                            <span className="font-mono">
                              {r.bankDetails.accountNumber}
                            </span>{' '}
                            · IFSC{' '}
                            <span className="font-mono">
                              {r.bankDetails.ifscCode}
                            </span>
                          </p>
                        )}

                        {r.remarks && (
                          <div className="flex items-start gap-2 rounded-lg border border-sky-200/80 bg-sky-50/70 p-2.5 text-slate-800">
                            <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <div>
                              <p className="font-semibold text-primary">
                                Admin Reply
                              </p>
                              <p className="mt-0.5 leading-relaxed">{r.remarks}</p>
                            </div>
                          </div>
                        )}

                        <p className="text-[11px] tabular-nums text-foreground-muted">
                          Submitted {formatDateTimeIST(r.createdAt)}
                          {r.reviewedAt
                            ? ` · Last updated ${formatDateTimeIST(r.reviewedAt)}`
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </>
      )}
    </div>
  );
}
