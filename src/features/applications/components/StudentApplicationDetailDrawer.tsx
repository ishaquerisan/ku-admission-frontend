import * as React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  FileWarning,
  GraduationCap,
  ListOrdered,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  ApplicationIndexEvaluationItem,
  FullApplicationDetail,
} from '../api/applications.api';
import { formatDateTimeIST } from '@/lib/formatters';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

interface StatusHistoryEntry {
  fromStatus: string | null;
  toStatus: string;
  reasonCode: string | null;
  safeNote: string | null;
  changedAt: string;
}

interface StudentApplicationDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  application?: FullApplicationDetail;
  history: StatusHistoryEntry[];
  canEdit?: boolean;
  onEdit?: () => void;
}

type DetailTab =
  | 'overview'
  | 'academic'
  | 'options_index'
  | 'allotment_admission'
  | 'claims_docs'
  | 'timeline';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getInitials(name?: string | null): string {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function statusBadgeVariant(status?: string | null): 'success' | 'warning' | 'danger' | 'primary' | 'default' {
  if (
    status === 'COMPLETED' ||
    status === 'SUBMITTED' ||
    status === 'PAID' ||
    status === 'ELIGIBLE' ||
    status === 'APPROVED' ||
    status === 'ACTIVE' ||
    status === 'ALLOCATED' ||
    status === 'PERMANENTLY_JOINED' ||
    status === 'VERIFIED' ||
    status === 'REPORTED' ||
    status === 'ACCEPTED' ||
    status === 'RESOLVED' ||
    status === 'ISSUED'
  ) {
    return 'success';
  }
  if (
    status === 'NOT_ELIGIBLE' ||
    status === 'REJECTED' ||
    status === 'FAILED' ||
    status === 'CANCELLED' ||
    status === 'JOINING_CANCELLED' ||
    status === 'DECLINED' ||
    status === 'EXPIRED'
  ) {
    return 'danger';
  }
  if (
    status === 'AWAITING_PAYMENT' ||
    status === 'PENDING' ||
    status === 'DRAFT' ||
    status === 'TEMPORARILY_JOINED' ||
    status === 'DEFECT_MEMO_ISSUED'
  ) {
    return 'warning';
  }
  return 'primary';
}

export function StudentApplicationDetailDrawer({
  open,
  onClose,
  loading,
  application,
  history,
  canEdit,
  onEdit,
}: StudentApplicationDetailDrawerProps) {
  const [activeTab, setActiveTab] = React.useState<DetailTab>('overview');
  const [expandedIndexId, setExpandedIndexId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setActiveTab('overview');
      setExpandedIndexId(null);
    }
  }, [open, application?.publicId]);

  const options = application?.options ?? [];
  const indexEvaluations = React.useMemo(
    () => application?.indexEvaluations ?? [],
    [application?.indexEvaluations],
  );
  const subjectMarks = application?.academicRecord?.subjectMarks ?? [];
  const claims = application?.claims ?? [];
  const documents = application?.documents ?? [];
  const journey = application?.admissionJourney;
  const allotments = journey?.allotments ?? [];
  const spotAdmissions = journey?.spotAdmissions ?? [];
  const quotaAdmissions = journey?.quotaAdmissions ?? [];
  const defectMemos = journey?.defectMemos ?? [];
  const transferCertificates = journey?.transferCertificates ?? [];
  const admissionRecordCount =
    allotments.length + spotAdmissions.length + quotaAdmissions.length;

  const activeQuota = quotaAdmissions.find((q) => q.status === 'APPROVED') ?? quotaAdmissions[0];
  const activeSpot = spotAdmissions.find((s) => s.status !== 'CANCELLED') ?? spotAdmissions[0];
  const activeAllotment = allotments.find((a) => a.isCurrent) ?? allotments[0];

  // Map coursePublicId -> generated index evaluation for quick lookup on applied options
  const indexByCoursePublicId = React.useMemo(() => {
    const map = new Map<string, ApplicationIndexEvaluationItem>();
    for (const ev of indexEvaluations) {
      if (ev.course?.publicId) {
        map.set(ev.course.publicId, ev);
      }
    }
    return map;
  }, [indexEvaluations]);

  const totalObtained =
    application?.academicRecord?.totalObtainedMarks ??
    subjectMarks.reduce((sum, m) => sum + (Number(m.obtainedMarks) || 0), 0);
  const totalMax =
    application?.academicRecord?.totalMaximumMarks ??
    subjectMarks.reduce((sum, m) => sum + (Number(m.maximumMarks) || 0), 0);
  const totalPct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : null;

  const tabs: Array<{ key: DetailTab; label: string; count?: number }> = [
    { key: 'overview', label: 'Personal & Address' },
    { key: 'academic', label: 'Academic & Marks', count: subjectMarks.length },
    {
      key: 'options_index',
      label: 'Options & Index Marks',
      count: options.length + indexEvaluations.length > 0 ? options.length : undefined,
    },
    {
      key: 'allotment_admission',
      label: 'Allotment & Admission',
      count: admissionRecordCount,
    },
    { key: 'claims_docs', label: 'Claims & Docs', count: claims.length + documents.length },
    { key: 'timeline', label: 'Timeline', count: history.length },
  ];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={application?.personal?.fullName || 'Student Application Profile'}
      description={
        application
          ? `${application.applicationNumber} · ${application.academicYear?.name || ''} · ${application.applicationRouteCode}`
          : 'Loading student application details...'
      }
      widthClass="max-w-4xl"
    >
      {loading || !application ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          {/* Hero Summary Card */}
          <div className="rounded-xl border border-border bg-gradient-to-br from-slate-50 via-white to-slate-50/70 p-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-xs">
                  {getInitials(application.personal?.fullName)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {application.personal?.fullName || 'Unnamed Applicant'}
                    </h3>
                    <Badge variant={statusBadgeVariant(application.status)}>
                      {application.status}
                    </Badge>
                    <Badge variant={statusBadgeVariant(application.paymentStatus)}>
                      Payment: {application.paymentStatus}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
                    <span className="font-mono font-semibold text-primary">
                      {application.applicationNumber}
                    </span>
                    {application.personal?.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {application.personal.email}
                      </span>
                    )}
                    {application.personal?.mobile && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {application.personal.mobile}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 text-right text-xs">
                {canEdit && onEdit && (
                  <Button type="button" size="sm" variant="primary" onClick={onEdit}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Application
                  </Button>
                )}
                <div>
                  <p className="text-foreground-muted">Completion</p>
                  <p className="text-sm font-bold tabular-nums text-primary">
                    {application.completionPercentage}%
                  </p>
                  {application.submittedAt && (
                    <p className="mt-0.5 text-[11px] text-foreground-muted">
                      Submitted {formatDateTimeIST(application.submittedAt)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quick KPI Tiles */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-white px-3 py-2">
                <p className="flex items-center gap-1 text-[11px] font-medium text-foreground-muted">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" />
                  Qualifying Marks
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                  {totalMax > 0 ? `${totalObtained} / ${totalMax}` : '—'}
                </p>
                {totalPct && (
                  <p className="text-[11px] text-foreground-muted">{totalPct}% aggregate</p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-white px-3 py-2">
                <p className="flex items-center gap-1 text-[11px] font-medium text-foreground-muted">
                  <ListOrdered className="h-3.5 w-3.5 text-accent" />
                  Applied Options
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                  {options.length}
                </p>
                <p className="text-[11px] text-foreground-muted">
                  {options.length > 0 ? 'College-course choices' : 'No options saved'}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-white px-3 py-2">
                <p className="flex items-center gap-1 text-[11px] font-medium text-foreground-muted">
                  <Calculator className="h-3.5 w-3.5 text-emerald-600" />
                  Index Marks
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                  {indexEvaluations.length > 0 ? `${indexEvaluations.length} Generated` : 'Pending'}
                </p>
                <p className="text-[11px] text-foreground-muted">
                  {indexEvaluations.length > 0
                    ? `Top: ${indexEvaluations[0]?.finalRankingMark ?? '—'}`
                    : 'Not generated yet'}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-white px-3 py-2">
                <p className="flex items-center gap-1 text-[11px] font-medium text-foreground-muted">
                  <FileCheck2 className="h-3.5 w-3.5 text-amber-600" />
                  Claims &amp; Docs
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                  {claims.length} / {documents.length}
                </p>
                <p className="text-[11px] text-foreground-muted">
                  {claims.length} claim(s) · {documents.length} file(s)
                </p>
              </div>
            </div>

            {/* Live Allotment / Spot / Quota Admission Highlight Strip */}
            {(activeQuota || activeSpot || activeAllotment) && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
                  {activeQuota && activeQuota.status === 'APPROVED' ? (
                    <span className="font-semibold text-teal-950">
                      Admitted via Quota ({activeQuota.poolCode}): {activeQuota.programmeName} @{' '}
                      {activeQuota.collegeName}
                    </span>
                  ) : activeSpot ? (
                    <span className="font-semibold text-teal-950">
                      Spot Admission ({activeSpot.poolCode}): {activeSpot.programmeName} @{' '}
                      {activeSpot.collegeName}
                    </span>
                  ) : activeAllotment ? (
                    <span className="font-semibold text-teal-950">
                      CAP Allotment (Round {activeAllotment.roundNumber} · {activeAllotment.poolCode}):{' '}
                      {activeAllotment.programmeName} @ {activeAllotment.collegeName}
                    </span>
                  ) : activeQuota ? (
                    <span className="font-semibold text-teal-950">
                      Quota Proposal ({activeQuota.poolCode} · {activeQuota.status}):{' '}
                      {activeQuota.programmeName} @ {activeQuota.collegeName}
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('allotment_admission')}
                  className="font-semibold text-teal-800 underline hover:text-teal-950"
                >
                  View Full Admission Details →
                </button>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === t.key
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-slate-100/80 text-foreground-muted hover:bg-slate-200/70 hover:text-foreground'
                }`}
              >
                {t.label}
                {t.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeTab === t.key
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-foreground-muted'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* TAB 1: Personal & Address */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <User className="h-4 w-4" />
                  Personal &amp; Guardian Details
                </h4>
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                  <InfoCell label="Full Name" value={application.personal?.fullName} />
                  <InfoCell label="Date of Birth" value={application.personal?.dateOfBirth} />
                  <InfoCell label="Gender" value={application.personal?.gender} />
                  <InfoCell label="Nationality" value={application.personal?.nationality} />
                  <InfoCell label="Place of Birth" value={application.personal?.placeOfBirth} />
                  <InfoCell label="Email" value={application.personal?.email} />
                  <InfoCell label="Mobile" value={application.personal?.mobile} />
                  <InfoCell label="Alternate Mobile" value={application.personal?.alternateMobile} />
                  <InfoCell label="Guardian Name" value={application.personal?.guardianName} />
                  <InfoCell label="Guardian Mobile" value={application.personal?.guardianMobile} />
                  <InfoCell label="Admission Route" value={application.applicationRouteCode} />
                  <InfoCell label="Academic Year" value={application.academicYear?.name} />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <MapPin className="h-4 w-4" />
                  Addresses
                </h4>
                {application.addresses.length === 0 ? (
                  <p className="text-xs text-foreground-muted">No address details saved.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {application.addresses.map((addr, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-border bg-slate-50/70 p-3 text-xs"
                      >
                        <Badge variant="primary" className="mb-2">
                          {addr.addressType}
                        </Badge>
                        <p className="font-medium text-foreground">
                          {addr.addressLine1}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                        </p>
                        {(addr.locality || addr.postOffice) && (
                          <p className="mt-0.5 text-foreground-muted">
                            {[addr.locality, addr.postOffice].filter(Boolean).join(', ')}
                          </p>
                        )}
                        <p className="mt-0.5 text-foreground-muted">
                          {addr.district}, {addr.state} — {addr.pinCode} ({addr.countryCode})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Academic & Marks */}
          {activeTab === 'academic' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <BookOpen className="h-4 w-4" />
                  Qualifying Examination Details
                </h4>
                {!application.academicRecord ? (
                  <p className="text-xs text-foreground-muted">
                    No academic record captured yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                    <InfoCell label="Board" value={application.academicRecord.boardName} />
                    <InfoCell label="Scheme" value={application.academicRecord.schemeName} />
                    <InfoCell label="Stream" value={application.academicRecord.streamName} />
                    <InfoCell
                      label="Qualifying Exam"
                      value={application.academicRecord.qualifyingExamName}
                    />
                    <InfoCell
                      label="Register Number"
                      value={application.academicRecord.registerNumber}
                      mono
                    />
                    <InfoCell
                      label="Passing Year / Result"
                      value={`${application.academicRecord.passingYear} · ${application.academicRecord.resultStatus}`}
                    />
                    <InfoCell
                      label="Institution"
                      value={application.academicRecord.institutionName}
                    />
                    <InfoCell
                      label="Institution District"
                      value={application.academicRecord.institutionDistrict}
                    />
                    <InfoCell
                      label="Attempts / Betterment"
                      value={`${application.academicRecord.attemptCount ?? 1} attempt(s)${
                        application.academicRecord.isBettermentExam ? ' · Betterment' : ''
                      }`}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    <GraduationCap className="h-4 w-4" />
                    Subject Marks ({subjectMarks.length})
                  </h4>
                  {totalMax > 0 && (
                    <Badge variant="accent">
                      Total: {totalObtained} / {totalMax} ({totalPct}%)
                    </Badge>
                  )}
                </div>
                {subjectMarks.length === 0 ? (
                  <p className="text-xs text-foreground-muted">No subject marks saved.</p>
                ) : (
                  <div className="overflow-x-auto rounded-md border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-slate-50 text-[11px] uppercase text-foreground-muted">
                        <tr>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Code</th>
                          <th className="px-3 py-2 text-right">Obtained</th>
                          <th className="px-3 py-2 text-right">Max</th>
                          <th className="px-3 py-2 text-right">%</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {subjectMarks.map((m, idx) => {
                          const pct =
                            m.obtainedMarks !== null && m.maximumMarks > 0
                              ? ((Number(m.obtainedMarks) / m.maximumMarks) * 100).toFixed(1)
                              : null;
                          return (
                            <tr key={idx} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2 font-medium text-foreground">
                                {m.subjectName}
                                {m.isLanguage && (
                                  <Badge variant="accent" className="ml-1.5">
                                    {m.languageType || 'Language'}
                                  </Badge>
                                )}
                                {m.isOptional && (
                                  <Badge variant="muted" className="ml-1">
                                    Optional
                                  </Badge>
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono text-foreground-muted">
                                {m.subjectCode}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-semibold">
                                {m.obtainedMarks ?? m.gradeValue ?? '—'}
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-foreground-muted">
                                {m.maximumMarks}
                              </td>
                              <td className="px-3 py-2 text-right font-mono text-foreground-muted">
                                {pct ? `${pct}%` : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Applied Options & Generated Index Marks */}
          {activeTab === 'options_index' && (
            <div className="space-y-5">
              {/* Applied College-Course Options */}
              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    <Building2 className="h-4 w-4" />
                    Applied College &amp; Course Options ({options.length})
                  </h4>
                  <span className="text-[11px] text-foreground-muted">
                    Ordered by student preference priority
                  </span>
                </div>

                {options.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-slate-50 p-4 text-center text-xs text-foreground-muted">
                    Student has not selected any college-course options yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {options.map((opt) => {
                      const matchedIndex = opt.course?.publicId
                        ? indexByCoursePublicId.get(opt.course.publicId)
                        : undefined;
                      return (
                        <div
                          key={opt.publicId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-slate-50/60 p-3"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">
                              #{opt.priorityOrder}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                {opt.course?.programmeName || 'Unknown Programme'}
                              </p>
                              <p className="text-xs text-foreground-muted">
                                <span className="font-medium text-foreground">
                                  {opt.college?.name || 'Unknown College'}
                                </span>
                                {opt.college?.district ? ` · ${opt.college.district}` : ''}
                                {opt.college?.taluk ? `, ${opt.college.taluk}` : ''}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {opt.course?.programmeCode && (
                                  <Badge variant="muted">{opt.course.programmeCode}</Badge>
                                )}
                                {opt.college?.collegeCode && (
                                  <Badge variant="default">{opt.college.collegeCode}</Badge>
                                )}
                                {opt.course?.programmeLevel && (
                                  <Badge variant="primary">{opt.course.programmeLevel}</Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            {matchedIndex ? (
                              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5">
                                <p className="text-[10px] font-semibold uppercase text-emerald-700">
                                  Final Index Mark
                                </p>
                                <p className="font-mono text-base font-bold text-emerald-900">
                                  {matchedIndex.finalRankingMark ?? '—'}
                                </p>
                                <p className="font-mono text-[10px] text-emerald-700">
                                  Base {matchedIndex.baseIndexMark ?? '—'} +{' '}
                                  {matchedIndex.totalWeightage} − {matchedIndex.attemptDeduction}
                                </p>
                              </div>
                            ) : (
                              <Badge variant="muted">Index Not Generated</Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* All Generated Index Marks for this Student */}
              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    <Calculator className="h-4 w-4" />
                    Generated Course Index Marks ({indexEvaluations.length})
                  </h4>
                  {indexEvaluations.length > 0 && (
                    <span className="text-[11px] text-foreground-muted">
                      Click any row to inspect 3-step breakdown
                    </span>
                  )}
                </div>

                {indexEvaluations.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-slate-50 p-4 text-center text-xs text-foreground-muted">
                    No index marks have been generated for this student yet. Run{' '}
                    <strong>Index Mark Calculation</strong> to compute marks.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {indexEvaluations.map((ev) => {
                      const isExpanded = expandedIndexId === ev.publicId;
                      return (
                        <div
                          key={ev.publicId}
                          className="rounded-lg border border-border bg-white overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIndexId(isExpanded ? null : ev.publicId)
                            }
                            className="flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-50"
                          >
                            <div>
                              <p className="text-xs font-semibold text-foreground">
                                {ev.course?.programmeCode} — {ev.course?.programmeName}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-foreground-muted">
                                <Badge variant={statusBadgeVariant(ev.eligibilityStatus)}>
                                  {ev.eligibilityStatus}
                                </Badge>
                                <span>Step 1: {ev.baseIndexMark ?? '—'}</span>
                                <span className="text-status-success">
                                  Step 2: +{ev.totalWeightage}
                                </span>
                                <span className="text-status-danger">
                                  Step 3: −{ev.attemptDeduction}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <div className="text-right">
                                <p className="text-[10px] uppercase text-foreground-muted">
                                  Final Index
                                </p>
                                <p className="font-mono text-sm font-bold text-primary">
                                  {ev.finalRankingMark ?? '—'}
                                </p>
                              </div>
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-foreground-muted" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-foreground-muted" />
                              )}
                            </div>
                          </button>

                          {isExpanded && ev.resultSnapshot && (
                            <div className="grid gap-3 border-t border-border bg-slate-50/70 p-3 text-xs md:grid-cols-3">
                              <div className="space-y-1.5">
                                <p className="font-semibold text-primary">
                                  Step 1 — Course Formula
                                </p>
                                {(ev.resultSnapshot.indexBreakdown || []).map((b, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center justify-between rounded border border-border bg-white px-2.5 py-1.5"
                                  >
                                    <div>
                                      <p className="font-medium">{b.label}</p>
                                      <p className="font-mono text-[10px] text-foreground-muted">
                                        {b.formula}
                                      </p>
                                    </div>
                                    <span className="font-mono font-semibold">{b.value}</span>
                                  </div>
                                ))}
                              </div>

                              <div className="space-y-1.5">
                                <p className="font-semibold text-primary">
                                  Step 2 — Weightage (+{ev.totalWeightage})
                                </p>
                                {(ev.resultSnapshot.weightageBreakdown || []).length === 0 ? (
                                  <p className="rounded border border-border bg-white p-2 text-foreground-muted">
                                    No weightage bonuses applied.
                                  </p>
                                ) : (
                                  (ev.resultSnapshot.weightageBreakdown || []).map((w, i) => (
                                    <div
                                      key={i}
                                      className="rounded border border-border bg-white p-2"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="font-medium">{w.name}</span>
                                        <Badge
                                          variant={
                                            w.status === 'APPLIED' ? 'success' : 'warning'
                                          }
                                        >
                                          {w.status === 'APPLIED'
                                            ? `+${w.appliedMarks}`
                                            : w.status}
                                        </Badge>
                                      </div>
                                      <p className="mt-0.5 text-[11px] text-foreground-muted">
                                        {w.reason}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <p className="font-semibold text-primary">
                                  Step 3 — Attempt Deduction (−{ev.attemptDeduction})
                                </p>
                                <div className="rounded border border-border bg-white p-2.5 space-y-1">
                                  <p>
                                    <strong>Attempts:</strong>{' '}
                                    {ev.resultSnapshot.attemptBreakdown?.attemptCount ?? 1}
                                  </p>
                                  <p className="text-[11px] text-foreground-muted">
                                    {ev.resultSnapshot.attemptBreakdown?.explanation ||
                                      'No attempt deduction.'}
                                  </p>
                                  <p className="pt-1 font-mono text-xs font-bold text-primary">
                                    Final: {ev.finalRankingMark ?? '—'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3B: Complete Allotment, Joining, Spot & Quota Admission Details */}
          {activeTab === 'allotment_admission' && (
            <div className="space-y-4">
              {/* 1. CAP Allotments & College Joining */}
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <GraduationCap className="h-4 w-4" />
                  CAP Allotment &amp; College Joining ({allotments.length})
                </h4>
                {allotments.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-slate-50 p-3.5 text-center text-xs text-foreground-muted">
                    No CAP allotment records found for this student yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {allotments.map((al) => (
                      <div
                        key={al.publicId}
                        className={`rounded-lg border p-3.5 text-xs ${
                          al.isCurrent
                            ? 'border-teal-300 bg-teal-50/40'
                            : 'border-border bg-slate-50/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-slate-900">
                                Round {al.roundNumber}: {al.roundName}
                              </span>
                              <Badge variant={al.isCurrent ? 'success' : 'muted'}>
                                {al.isCurrent ? 'Current Allotment' : al.status}
                              </Badge>
                              <Badge variant="accent">{al.poolCode}</Badge>
                              <Badge variant="default">Option #{al.allottedPriority}</Badge>
                              <Badge variant="muted">Rank #{al.rankUsed}</Badge>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-foreground">
                              {al.programmeName} ({al.programmeCode})
                            </p>
                            <p className="text-foreground-muted">
                              {al.collegeName} ({al.collegeCode}) · Seat Type: {al.seatType}
                            </p>
                          </div>
                          {al.allottedAt && (
                            <span className="text-[11px] text-foreground-muted">
                              Allotted {formatDateTimeIST(al.allottedAt)}
                            </span>
                          )}
                        </div>

                        {/* Confirmation, Payment, Reporting, Verification & Joining Grid */}
                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2.5 sm:grid-cols-5">
                          <div>
                            <p className="text-[10px] uppercase text-foreground-muted">Response</p>
                            <Badge variant={statusBadgeVariant(al.responseStatus)} className="mt-0.5">
                              {al.responseStatus || 'PENDING'}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-foreground-muted">Admission Fee</p>
                            <Badge variant={statusBadgeVariant(al.paymentStatus)} className="mt-0.5">
                              {al.paymentStatus || 'NOT_STARTED'}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-foreground-muted">Reporting</p>
                            <Badge variant={statusBadgeVariant(al.reportingStatus)} className="mt-0.5">
                              {al.reportingStatus || 'NOT_REPORTED'}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-foreground-muted">Doc Verify</p>
                            <Badge
                              variant={statusBadgeVariant(al.documentVerificationStatus)}
                              className="mt-0.5"
                            >
                              {al.documentVerificationStatus || 'NOT_STARTED'}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-foreground-muted">Joining Status</p>
                            <Badge variant={statusBadgeVariant(al.joiningStatus)} className="mt-0.5">
                              {al.joiningStatus || 'NOT_JOINED'}
                            </Badge>
                          </div>
                        </div>

                        {(al.acceptanceReference || al.overallStatus) && (
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-foreground-muted">
                            {al.acceptanceReference && (
                              <span>
                                Ref:{' '}
                                <strong className="font-mono text-foreground">
                                  {al.acceptanceReference}
                                </strong>
                              </span>
                            )}
                            {al.overallStatus && (
                              <span>
                                Stage: <strong className="text-foreground">{al.overallStatus}</strong>
                              </span>
                            )}
                            {al.reportedAt && (
                              <span>Reported: {formatDateTimeIST(al.reportedAt)}</span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Spot Admission Records */}
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Sparkles className="h-4 w-4" />
                  Spot Admission ({spotAdmissions.length})
                </h4>
                {spotAdmissions.length === 0 ? (
                  <p className="text-xs text-foreground-muted">
                    Not admitted through Spot Admission.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {spotAdmissions.map((sp) => (
                      <div
                        key={sp.publicId}
                        className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-bold text-primary">
                                {sp.allocationReference}
                              </span>
                              <Badge variant={statusBadgeVariant(sp.status)}>{sp.status}</Badge>
                              <Badge variant="accent">{sp.poolCode}</Badge>
                              {sp.joiningStatus && (
                                <Badge variant={statusBadgeVariant(sp.joiningStatus)}>
                                  Joining: {sp.joiningStatus}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-1 font-semibold text-foreground">
                              {sp.programmeName} ({sp.programmeCode})
                            </p>
                            <p className="text-foreground-muted">
                              {sp.collegeName} ({sp.collegeCode}) · Session: {sp.sessionCode} · Order:{' '}
                              {sp.approvalOrderReference}
                            </p>
                            {sp.remarks && (
                              <p className="mt-1 text-[11px] text-slate-600">
                                Remarks: {sp.remarks}
                              </p>
                            )}
                          </div>
                          {sp.allocatedAt && (
                            <span className="text-[11px] text-foreground-muted">
                              {formatDateTimeIST(sp.allocatedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Quota-Based Admissions (Sports / Management / Community / Special) */}
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Award className="h-4 w-4" />
                  Quota-Based Admission — Sports / Management / Community / Special ({quotaAdmissions.length})
                </h4>
                {quotaAdmissions.length === 0 ? (
                  <p className="text-xs text-foreground-muted">
                    No Quota-based admission proposals or approvals recorded.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {quotaAdmissions.map((qa) => (
                      <div
                        key={qa.publicId}
                        className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-bold text-primary">
                                {qa.proposalReference}
                              </span>
                              <Badge variant={statusBadgeVariant(qa.status)}>
                                {qa.status === 'APPROVED' ? 'ADMITTED (APPROVED)' : qa.status}
                              </Badge>
                              <Badge variant="accent">{qa.poolCode}</Badge>
                              <Badge variant="muted">{qa.seatType}</Badge>
                            </div>
                            <p className="mt-1 font-semibold text-foreground">
                              {qa.programmeName} ({qa.programmeCode})
                            </p>
                            <p className="text-foreground-muted">
                              {qa.collegeName} ({qa.collegeCode}) · Policy Order:{' '}
                              {qa.policyOrderReference}
                              {qa.evidenceReference ? ` · Ref: ${qa.evidenceReference}` : ''}
                            </p>
                            {qa.decisionRemarks && (
                              <p className="mt-1 text-[11px] text-slate-600">
                                Decision Remarks: {qa.decisionRemarks}
                              </p>
                            )}
                          </div>
                          <div className="text-right text-[11px] text-foreground-muted">
                            {qa.submittedAt && (
                              <p>Submitted: {formatDateTimeIST(qa.submittedAt)}</p>
                            )}
                            {qa.decidedAt && <p>Decided: {formatDateTimeIST(qa.decidedAt)}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Defect Memos (if any) */}
              {defectMemos.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4">
                  <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-900">
                    <FileWarning className="h-4 w-4" />
                    Defect Memos ({defectMemos.length})
                  </h4>
                  <div className="space-y-2">
                    {defectMemos.map((dm) => (
                      <div
                        key={dm.publicId}
                        className="rounded-md border border-amber-200 bg-white p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-900">
                              {dm.memoReference}
                            </span>
                            <Badge variant="muted">{dm.documentCode}</Badge>
                            <Badge variant={statusBadgeVariant(dm.status)}>{dm.status}</Badge>
                          </div>
                          <span className="text-[11px] text-foreground-muted">
                            {dm.collegeName}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-700">{dm.defectReason}</p>
                        {dm.resolutionRemarks && (
                          <p className="mt-0.5 text-[11px] text-emerald-700">
                            Resolution: {dm.resolutionRemarks}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Transfer Certificates (if any) */}
              {transferCertificates.length > 0 && (
                <div className="rounded-lg border border-border bg-surface p-4">
                  <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    <FileCheck2 className="h-4 w-4" />
                    Transfer Certificates Issued ({transferCertificates.length})
                  </h4>
                  <div className="space-y-2">
                    {transferCertificates.map((tc) => (
                      <div
                        key={tc.publicId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-slate-50/70 p-2.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-primary">{tc.tcNumber}</span>
                            <Badge variant={statusBadgeVariant(tc.status)}>{tc.status}</Badge>
                            <span className="text-foreground-muted">v{tc.versionNumber}</span>
                          </div>
                          <p className="mt-0.5 text-slate-700">
                            {tc.collegeName}
                            {tc.programmeName ? ` · ${tc.programmeName}` : ''} — {tc.reason}
                          </p>
                        </div>
                        <span className="text-[11px] text-foreground-muted">
                          Issued: {tc.issueDate}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Claims & Documents */}
          {activeTab === 'claims_docs' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Award className="h-4 w-4" />
                  Reservation, Weightage &amp; Special Claims ({claims.length})
                </h4>
                {claims.length === 0 ? (
                  <p className="text-xs text-foreground-muted">
                    No reservation or weightage claims declared.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {claims.map((c) => (
                      <div
                        key={c.publicId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-slate-50/60 p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant="primary">{c.claimType}</Badge>
                            <span className="font-semibold text-foreground">{c.claimCode}</span>
                          </div>
                          {(c.certificateNumber || c.issuingAuthority) && (
                            <p className="mt-1 text-foreground-muted">
                              Cert: {c.certificateNumber || '—'} · Authority:{' '}
                              {c.issuingAuthority || '—'}
                            </p>
                          )}
                        </div>
                        <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                  <ShieldCheck className="h-4 w-4" />
                  Uploaded Documents ({documents.length})
                </h4>
                {documents.length === 0 ? (
                  <p className="text-xs text-foreground-muted">No documents uploaded.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border text-xs">
                    {documents.map((doc) => (
                      <li
                        key={doc.publicId}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-foreground">{doc.documentCode}</p>
                          <p className="text-foreground-muted">
                            {doc.originalFileName} · {formatBytes(doc.fileSizeBytes)}
                          </p>
                        </div>
                        <Badge variant={statusBadgeVariant(doc.documentStatus)}>
                          {doc.documentStatus}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Status Timeline */}
          {activeTab === 'timeline' && (
            <div className="rounded-lg border border-border bg-surface p-4">
              <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                <Clock className="h-4 w-4" />
                Application Status Timeline
              </h4>
              {history.length === 0 ? (
                <p className="text-xs text-foreground-muted">No status changes recorded yet.</p>
              ) : (
                <ol className="relative ml-2 space-y-3 border-l border-border pl-4 text-xs">
                  {history.map((h, idx) => (
                    <li key={idx} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary" />
                      <div className="rounded-md border border-border bg-slate-50/60 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={statusBadgeVariant(h.toStatus)}>{h.toStatus}</Badge>
                          <span className="tabular-nums text-foreground-muted">
                            {formatDateTimeIST(h.changedAt)}
                          </span>
                        </div>
                        {h.safeNote && (
                          <p className="mt-1 text-foreground-muted">{h.safeNote}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}

function InfoCell({
  label,
  value,
  mono,
}: {
  label: string;
  value?: string | number | null;
  mono?: boolean;
}) {
  return (
    <div className="rounded-md border border-border/70 bg-slate-50/50 px-2.5 py-2">
      <p className="text-[11px] text-foreground-muted">{label}</p>
      <p
        className={`mt-0.5 font-medium text-foreground ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value !== undefined && value !== null && String(value).trim() !== ''
          ? value
          : '—'}
      </p>
    </div>
  );
}
