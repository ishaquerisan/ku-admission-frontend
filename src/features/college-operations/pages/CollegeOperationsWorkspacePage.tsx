import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  FileText,
  Mail,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  collegeOperationsApi,
  type CollegeAdmissionStudentItem,
  type CollegeRankListItem,
  type SpotSessionItem,
  type TransferCertificateItem,
} from '../api/college-operations.api';
import { collegesApi } from '@/features/colleges/api/colleges.api';
import { useAuth } from '@/app/providers/AuthProvider';
import { PERMISSIONS } from '@/constants/permissions';
import { hasPermission } from '@/lib/permissions';
import { extractErrorMessage } from '@/lib/utils';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

type TabKey =
  | 'students'
  | 'rank-lists'
  | 'vacancies'
  | 'quotas'
  | 'spot'
  | 'transfers'
  | 'messages'
  | 'reports';

export function CollegeOperationsWorkspacePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'students';
  const initialFilter = searchParams.get('filter') || 'all';

  const isUniversitySide = Boolean(
    user?.roles.some((r) =>
      ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF'].includes(r.code),
    ),
  );
  const canConfigureSpot = hasPermission(user, PERMISSIONS.COLLEGE_SPOT_ADMISSION_CONFIGURE);
  const canIssueTc = hasPermission(user, PERMISSIONS.COLLEGE_TC_ISSUE);

  const [tab, setTab] = React.useState<TabKey>(initialTab);
  const [selectedCollegePublicId, setSelectedCollegePublicId] = React.useState('');

  // Students tab state
  const [studentFilter, setStudentFilter] = React.useState(initialFilter);
  const [studentSearch, setStudentSearch] = React.useState('');
  const [studentCourseFilter, setStudentCourseFilter] = React.useState('');
  const [studentPoolFilter, setStudentPoolFilter] = React.useState('');
  const [studentPage, setStudentPage] = React.useState(1);

  // Rank list search & filter state
  const [rankListSearch, setRankListSearch] = React.useState('');
  const [rankListCourseFilter, setRankListCourseFilter] = React.useState('ALL');
  const [rankListTypeFilter, setRankListTypeFilter] = React.useState('ALL');
  const [viewingRankList, setViewingRankList] = React.useState<CollegeRankListItem | null>(null);
  const [rlSearch, setRlSearch] = React.useState('');

  // Seat matrix & vacancies search & filter state
  const [vacancySearch, setVacancySearch] = React.useState('');
  const [vacancyCourseFilter, setVacancyCourseFilter] = React.useState('ALL');
  const [vacancyStatusFilter, setVacancyStatusFilter] = React.useState<'ALL' | 'AVAILABLE' | 'FULL'>('ALL');

  // Quota-based admissions search & filter state
  const [quotaSearch, setQuotaSearch] = React.useState('');
  const [quotaCourseFilter, setQuotaCourseFilter] = React.useState('ALL');
  const [quotaSeatTypeFilter, setQuotaSeatTypeFilter] = React.useState<'ALL' | 'REGULAR' | 'ADDITIONAL'>('ALL');
  const [quotaVacancyFilter, setQuotaVacancyFilter] = React.useState<'ALL' | 'AVAILABLE' | 'FULL'>('ALL');

  // Spot admissions search & filter state
  const [spotSearch, setSpotSearch] = React.useState('');
  const [spotStatusFilter, setSpotStatusFilter] = React.useState('ALL');

  // TC issue & preview modal + transfer/TC search & filter state
  const [tcTarget, setTcTarget] = React.useState<CollegeAdmissionStudentItem | null>(null);
  const [tcReason, setTcReason] = React.useState('');
  const [tcIsReissue, setTcIsReissue] = React.useState(false);
  const [viewingTc, setViewingTc] = React.useState<TransferCertificateItem | null>(null);
  const [transferDirection, setTransferDirection] = React.useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [transferSearch, setTransferSearch] = React.useState('');
  const [tcSearch, setTcSearch] = React.useState('');
  const [tcStatusFilter, setTcStatusFilter] = React.useState<'ALL' | 'ACTIVE' | 'SUPERSEDED'>('ALL');

  // Spot session & allocation state
  const [spotSessionModalOpen, setSpotSessionModalOpen] = React.useState(false);
  const [spotForm, setSpotForm] = React.useState({
    collegePublicId: '',
    title: '',
    approvalOrderReference: '',
    allowedPoolCodes: 'OPEN,SEBC,SC,ST',
    startsAt: new Date().toISOString().slice(0, 16),
    endsAt: new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 16),
  });
  const [activeSpotSession, setActiveSpotSession] = React.useState<SpotSessionItem | null>(null);
  const [spotAllocForm, setSpotAllocForm] = React.useState({
    courseOfferingPublicId: '',
    applicationPublicId: '',
    poolCode: 'OPEN',
    categoryCode: 'OPEN',
    remarks: '',
  });

  // Messaging state
  const [newConvOpen, setNewConvOpen] = React.useState(false);
  const [convForm, setConvForm] = React.useState({
    collegePublicId: '',
    sectionName: 'UG Admission Section',
    category: 'GENERAL_ENQUIRY',
    priority: 'NORMAL',
    subject: '',
    body: '',
  });
  const [selectedConvId, setSelectedConvId] = React.useState<string | null>(null);
  const [replyBody, setReplyBody] = React.useState('');
  const [isInternalNote, setIsInternalNote] = React.useState(false);

  React.useEffect(() => {
    const t = searchParams.get('tab') as TabKey | null;
    if (t) setTab(t);
    const f = searchParams.get('filter');
    if (f) setStudentFilter(f);
  }, [searchParams]);

  const collegesListQuery = useQuery({
    queryKey: ['colleges', 'selector'],
    queryFn: () => collegesApi.list({ page: 1, limit: 100 }),
    enabled: isUniversitySide,
  });

  const collegeParam = isUniversitySide
    ? selectedCollegePublicId || undefined
    : undefined;

  const admissionsQuery = useQuery({
    queryKey: [
      'college-ops',
      'admissions',
      collegeParam,
      studentFilter,
      studentSearch,
      studentCourseFilter,
      studentPoolFilter,
      studentPage,
    ],
    queryFn: () =>
      collegeOperationsApi.listAdmissions({
        collegePublicId: collegeParam,
        filter: studentFilter,
        search: studentSearch || undefined,
        courseOfferingPublicId: studentCourseFilter || undefined,
        poolCode: studentPoolFilter || undefined,
        page: studentPage,
        limit: 20,
      }),
    enabled: tab === 'students',
  });

  const rankListsQuery = useQuery({
    queryKey: ['college-ops', 'rank-lists', collegeParam],
    queryFn: () => collegeOperationsApi.listRankLists(collegeParam),
    enabled: tab === 'rank-lists',
  });

  const rankListEntriesQuery = useQuery({
    queryKey: ['college-ops', 'rank-list-entries', viewingRankList?.publicId, rlSearch],
    queryFn: () =>
      collegeOperationsApi.getRankListEntries(viewingRankList!.publicId, {
        search: rlSearch || undefined,
        page: 1,
        limit: 50,
      }),
    enabled: Boolean(viewingRankList?.publicId),
  });

  const vacanciesQuery = useQuery({
    queryKey: ['college-ops', 'vacancies', collegeParam],
    queryFn: () => collegeOperationsApi.getVacancies(collegeParam),
    enabled: tab === 'vacancies' || tab === 'spot' || tab === 'students',
  });

  const quotaAdmissionsQuery = useQuery({
    queryKey: ['college-ops', 'quota-admissions', collegeParam],
    queryFn: () => collegeOperationsApi.getQuotaAdmissions(collegeParam),
    enabled: tab === 'quotas',
  });

  const transfersQuery = useQuery({
    queryKey: ['college-ops', 'transfers', collegeParam, transferDirection],
    queryFn: () =>
      collegeOperationsApi.listTransfers({
        collegePublicId: collegeParam,
        direction: transferDirection,
      }),
    enabled: tab === 'transfers',
  });

  const tcQuery = useQuery({
    queryKey: ['college-ops', 'tcs', collegeParam],
    queryFn: () => collegeOperationsApi.listTransferCertificates(collegeParam),
    enabled: tab === 'transfers',
  });

  const spotSessionsQuery = useQuery({
    queryKey: ['college-ops', 'spot-sessions', collegeParam],
    queryFn: () => collegeOperationsApi.listSpotSessions(collegeParam),
    enabled: tab === 'spot',
  });

  const spotAllocationsQuery = useQuery({
    queryKey: ['college-ops', 'spot-allocations', collegeParam],
    queryFn: () => collegeOperationsApi.listSpotAllocations(collegeParam),
    enabled: tab === 'spot',
  });

  const spotCandidatesQuery = useQuery({
    queryKey: [
      'college-ops',
      'spot-candidates',
      activeSpotSession?.publicId,
      spotAllocForm.courseOfferingPublicId,
    ],
    queryFn: () =>
      collegeOperationsApi.getSpotCandidates(activeSpotSession!.publicId, {
        courseOfferingPublicId: spotAllocForm.courseOfferingPublicId || undefined,
      }),
    enabled: Boolean(activeSpotSession?.publicId),
  });

  const conversationsQuery = useQuery({
    queryKey: ['college-ops', 'conversations', collegeParam],
    queryFn: () => collegeOperationsApi.listConversations({ collegePublicId: collegeParam }),
    enabled: tab === 'messages',
  });

  const convDetailsQuery = useQuery({
    queryKey: ['college-ops', 'conversation-details', selectedConvId],
    queryFn: () => collegeOperationsApi.getConversation(selectedConvId!),
    enabled: Boolean(selectedConvId),
  });

  const issueTcMutation = useMutation({
    mutationFn: () => {
      if (!tcTarget?.confirmationPublicId) {
        throw new Error('Student has no admission confirmation record.');
      }
      return collegeOperationsApi.issueTransferCertificate({
        confirmationPublicId: tcTarget.confirmationPublicId,
        reason: tcReason,
        isReissue: tcIsReissue,
      });
    },
    onSuccess: () => {
      toast.success('Transfer Certificate issued successfully.');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'tcs'] });
      setTcTarget(null);
      setTcReason('');
      setTcIsReissue(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const ackTransferMutation = useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: 'IN' | 'OUT' }) =>
      collegeOperationsApi.acknowledgeTransfer(id, { direction }),
    onSuccess: () => {
      toast.success('Transfer acknowledged.');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'transfers'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createSpotSessionMutation = useMutation({
    mutationFn: () =>
      collegeOperationsApi.createSpotSession({
        collegePublicId: spotForm.collegePublicId || selectedCollegePublicId,
        title: spotForm.title,
        approvalOrderReference: spotForm.approvalOrderReference,
        allowedPoolCodes: spotForm.allowedPoolCodes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        startsAt: new Date(spotForm.startsAt).toISOString(),
        endsAt: new Date(spotForm.endsAt).toISOString(),
        allowOnlyPublishedRankCandidates: true,
      }),
    onSuccess: () => {
      toast.success('Spot Admission session authorised and activated.');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'spot-sessions'] });
      setSpotSessionModalOpen(false);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const allocateSpotMutation = useMutation({
    mutationFn: () =>
      collegeOperationsApi.allocateSpotSeat(activeSpotSession!.publicId, {
        courseOfferingPublicId: spotAllocForm.courseOfferingPublicId,
        applicationPublicId: spotAllocForm.applicationPublicId,
        poolCode: spotAllocForm.poolCode,
        categoryCode: spotAllocForm.categoryCode || spotAllocForm.poolCode,
        remarks: spotAllocForm.remarks || undefined,
      }),
    onSuccess: () => {
      toast.success('Spot seat allocated atomically and vacancy updated.');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'spot-allocations'] });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'vacancies'] });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'spot-sessions'] });
      setActiveSpotSession(null);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createConvMutation = useMutation({
    mutationFn: () =>
      collegeOperationsApi.createConversation({
        collegePublicId: isUniversitySide
          ? convForm.collegePublicId || selectedCollegePublicId || undefined
          : undefined,
        sectionName: convForm.sectionName,
        category: convForm.category,
        priority: convForm.priority,
        subject: convForm.subject,
        body: convForm.body,
      }),
    onSuccess: (created) => {
      toast.success('Message sent.');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'conversations'] });
      setNewConvOpen(false);
      setSelectedConvId(created.publicId);
      setConvForm((prev) => ({ ...prev, subject: '', body: '' }));
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const replyConvMutation = useMutation({
    mutationFn: () =>
      collegeOperationsApi.replyToConversation(selectedConvId!, {
        body: replyBody,
        isInternalSectionNote: isUniversitySide ? isInternalNote : false,
      }),
    onSuccess: () => {
      toast.success('Reply posted.');
      setReplyBody('');
      setIsInternalNote(false);
      queryClient.invalidateQueries({
        queryKey: ['college-ops', 'conversation-details', selectedConvId],
      });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'conversations'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const exportCsvReport = async (reportType: string) => {
    try {
      const report = await collegeOperationsApi.getReport(reportType, collegeParam);
      if (report.rows.length === 0) {
        toast.info(`No records found for '${reportType}' register.`);
        return;
      }
      const headers = Object.keys(report.rows[0]);
      const csvLines = [
        headers.join(','),
        ...report.rows.map((row) =>
          headers
            .map((h) => {
              const v = row[h];
              const str =
                v === null || v === undefined
                  ? ''
                  : typeof v === 'object'
                    ? JSON.stringify(v)
                    : String(v);
              return `"${str.replace(/"/g, '""')}"`;
            })
            .join(','),
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ku-college-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${report.rowCount} rows (${reportType}).`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'students', label: 'Allotted & Admitted Students' },
    { key: 'rank-lists', label: 'Published Rank Lists' },
    { key: 'vacancies', label: 'Seat Matrix & Vacancies' },
    { key: 'quotas', label: 'Quota-Based Admissions' },
    { key: 'spot', label: 'Spot Admissions' },
    { key: 'transfers', label: 'Transfers & Transfer Certificates' },
    { key: 'messages', label: 'Section Messaging' },
    { key: 'reports', label: 'Registers & Exports' },
  ];

  const handleTabChange = (next: TabKey) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const activeTabMeta: Record<TabKey, { title: string; description: string }> = {
    students: {
      title:
        studentFilter === 'admitted'
          ? 'Admitted Students'
          : 'Allotted & Admitted Students',
      description:
        'View students officially allotted to your college, track payment, reporting, verification, and joining status, or issue Transfer Certificates.',
    },
    'rank-lists': {
      title: 'Published Rank Lists',
      description:
        'Read-only university published rank lists for programmes offered by your college.',
    },
    vacancies: {
      title: 'Seat Matrix & Live Vacancies',
      description:
        'Approved Level 6 seat matrices, sanctioned intake, additional seats, occupancy, and live vacancy counts.',
    },
    quotas: {
      title: 'Quota-Based Admissions',
      description:
        'Course-wise reservation/quota seat breakdown, central vs spot occupancy, and live quota vacancies.',
    },
    spot: {
      title: 'Spot Admissions',
      description:
        'Conduct concurrency-safe spot admissions during university-authorised spot sessions.',
    },
    transfers: {
      title: 'Transfers & Transfer Certificates',
      description:
        'Track official transferred-in and transferred-out students and issue or print numbered Transfer Certificates.',
    },
    messages: {
      title: 'Section Messaging',
      description:
        'Communicate securely with authorised University Admission Sections regarding seats, defects, transfers, and queries.',
    },
    reports: {
      title: 'Reports & Audited Registers',
      description:
        'Export college-scoped admission, verification, vacancy, quota, transfer, TC, spot, staff, and messaging registers.',
    },
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={activeTabMeta[tab].title}
        description={activeTabMeta[tab].description}
        actions={
          isUniversitySide && (
            <select
              value={selectedCollegePublicId}
              onChange={(e) => setSelectedCollegePublicId(e.target.value)}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">All / Select College...</option>
              {(collegesListQuery.data?.items || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name} ({c.collegeCode})
                </option>
              ))}
            </select>
          )
        }
      />

      {isUniversitySide && (
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-xs">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
              className={
                tab === t.key
                  ? 'rounded-lg bg-gradient-to-r from-[#0b1f3a] to-[#12315b] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all'
                  : 'rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900'
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: ALLOTTED & ADMITTED STUDENTS */}
      {tab === 'students' && (
        <div className="space-y-4">
          <Card className="border-slate-200/90 bg-white shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      setStudentPage(1);
                    }}
                    placeholder="Quick search by Application #, Student Name, or Programme..."
                    className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {studentSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudentSearch('');
                        setStudentPage(1);
                      }}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <Link
                  to={
                    isUniversitySide
                      ? '/admission-confirmation'
                      : `${ROUTE_PATHS.COLLEGE_HOME}/admission-confirmation`
                  }
                >
                  <Button size="sm" variant="primary" className="h-11 rounded-xl px-4">
                    <ShieldCheck className="h-4 w-4" />
                    Verify &amp; Join
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  aria-label="Filter by Status"
                  value={studentFilter}
                  onChange={(e) => {
                    setStudentFilter(e.target.value);
                    setStudentPage(1);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="all">All Statuses</option>
                  <option value="reported">Reported</option>
                  <option value="admitted">Admitted (All)</option>
                  <option value="temp_joined">Temp Joined</option>
                  <option value="perm_joined">Perm Joined</option>
                  <option value="defects">Open Defects</option>
                  <option value="payment_pending">Payment Pending</option>
                </select>
                <select
                  aria-label="Filter by Programme"
                  value={studentCourseFilter}
                  onChange={(e) => {
                    setStudentCourseFilter(e.target.value);
                    setStudentPage(1);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="">All Programmes</option>
                  {(vacanciesQuery.data || []).map((v) => (
                    <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                      {v.programmeName}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by Quota Pool"
                  value={studentPoolFilter}
                  onChange={(e) => {
                    setStudentPoolFilter(e.target.value);
                    setStudentPage(1);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                >
                  <option value="">All Quotas / Pools</option>
                  {Array.from(
                    new Set(
                      (vacanciesQuery.data || []).flatMap((v) => v.pools.map((p) => p.poolCode)),
                    ),
                  ).map((pool) => (
                    <option key={pool} value={pool}>
                      {pool}
                    </option>
                  ))}
                </select>
              </div>

              {(studentSearch ||
                studentFilter !== 'all' ||
                studentCourseFilter ||
                studentPoolFilter) && (
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-600">Filters active</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentSearch('');
                      setStudentFilter('all');
                      setStudentCourseFilter('');
                      setStudentPoolFilter('');
                      setStudentPage(1);
                    }}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">

          {admissionsQuery.isLoading ? (
            <CardContent className="p-6"><Skeleton className="h-40 w-full" /></CardContent>
          ) : (admissionsQuery.data?.items || []).length === 0 ? (
            <CardContent className="p-6 text-sm text-foreground-muted">
              No allotted students match the selected filter.
            </CardContent>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                    <tr>
                      <th className="px-4 py-3">Student &amp; Application</th>
                      <th className="px-4 py-3">Course &amp; Quota</th>
                      <th className="px-4 py-3">L9 Payment</th>
                      <th className="px-4 py-3">Reporting &amp; Docs</th>
                      <th className="px-4 py-3">Joining</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {admissionsQuery.data!.items.map((s) => (
                      <tr key={s.allotmentPublicId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{s.studentName}</p>
                          <p className="font-mono text-xs text-foreground-muted">
                            {s.applicationNumber} · Rank #{s.rankUsed}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium">{s.programmeName}</p>
                          <p className="text-foreground-muted">
                            {s.poolCode} / {s.categoryCode} ({s.seatType})
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={s.paymentStatus === 'SUCCESS' ? 'success' : 'warning'}>
                            {s.paymentStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs space-y-1">
                          <div><Badge variant="default">{s.reportingStatus}</Badge></div>
                          <div>
                            <Badge variant={s.documentVerificationStatus === 'VERIFIED' ? 'success' : 'warning'}>
                              Docs: {s.documentVerificationStatus}
                            </Badge>
                            {s.openDefectCount > 0 && (
                              <Badge variant="danger" className="ml-1">
                                {s.openDefectCount} Defect(s)
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              s.joiningStatus === 'PERMANENTLY_JOINED'
                                ? 'success'
                                : s.joiningStatus === 'TEMPORARILY_JOINED'
                                  ? 'warning'
                                  : 'muted'
                            }
                          >
                            {s.joiningStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {canIssueTc &&
                            s.confirmationPublicId &&
                            ['TEMPORARILY_JOINED', 'PERMANENTLY_JOINED', 'CANCELLED'].includes(
                              s.joiningStatus,
                            ) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setTcTarget(s)}
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Issue TC
                              </Button>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                meta={admissionsQuery.data!.meta}
                onPageChange={setStudentPage}
              />
            </>
          )}
          </Card>
        </div>
      )}

      {/* TAB 2: PUBLISHED RANK LISTS (READ-ONLY) */}
      {tab === 'rank-lists' && (() => {
        const allRankLists = rankListsQuery.data || [];
        const rankListTypes = Array.from(new Set(allRankLists.map((r) => r.rankListType)));
        const rankListCourses = Array.from(
          new Map(
            allRankLists
              .filter((r) => r.course?.programmeName)
              .map((r) => [
                r.course!.programmeCode || r.course!.programmeName,
                {
                  key: r.course!.programmeCode || r.course!.programmeName,
                  label: r.course!.programmeCode
                    ? `${r.course!.programmeName} (${r.course!.programmeCode})`
                    : r.course!.programmeName,
                },
              ]),
          ).values(),
        );
        const q = rankListSearch.trim().toLowerCase();
        const filteredRankLists = allRankLists.filter((rl) => {
          const courseKey = rl.course?.programmeCode || rl.course?.programmeName || '';
          if (rankListCourseFilter !== 'ALL' && courseKey !== rankListCourseFilter) {
            return false;
          }
          if (rankListTypeFilter !== 'ALL' && rl.rankListType !== rankListTypeFilter) {
            return false;
          }
          if (!q) return true;
          return (
            rl.rankListName.toLowerCase().includes(q) ||
            (rl.course?.programmeName || '').toLowerCase().includes(q) ||
            (rl.course?.programmeCode || '').toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-4">
            <Card className="border-slate-200/90 bg-white shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={rankListSearch}
                    onChange={(e) => setRankListSearch(e.target.value)}
                    placeholder="Quick search by Rank List Name or Programme..."
                    className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {rankListSearch && (
                    <button
                      type="button"
                      onClick={() => setRankListSearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    aria-label="Filter by Course"
                    value={rankListCourseFilter}
                    onChange={(e) => setRankListCourseFilter(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Courses ({rankListCourses.length})</option>
                    {rankListCourses.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Rank List Type"
                    value={rankListTypeFilter}
                    onChange={(e) => setRankListTypeFilter(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Rank List Types</option>
                    {rankListTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                {(rankListSearch ||
                  rankListCourseFilter !== 'ALL' ||
                  rankListTypeFilter !== 'ALL') && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">
                      Showing <strong className="text-slate-900">{filteredRankLists.length}</strong>{' '}
                      of <strong>{allRankLists.length}</strong> rank lists
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRankListSearch('');
                        setRankListCourseFilter('ALL');
                        setRankListTypeFilter('ALL');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
              <CardHeader className="border-b border-border bg-slate-50/60">
                <CardTitle>Published Rank Lists ({filteredRankLists.length})</CardTitle>
              </CardHeader>
            <CardContent className="p-0">
              {rankListsQuery.isLoading ? (
                <div className="p-6"><Skeleton className="h-32 w-full" /></div>
              ) : filteredRankLists.length === 0 ? (
                <p className="p-6 text-sm text-foreground-muted">
                  No published rank lists match your search or filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs font-semibold uppercase text-foreground-muted">
                      <tr>
                        <th className="px-4 py-3">Rank List</th>
                        <th className="px-4 py-3">Programme</th>
                        <th className="px-4 py-3">Type / Version</th>
                        <th className="px-4 py-3">Candidates</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredRankLists.map((rl) => (
                        <tr key={rl.publicId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-medium">{rl.rankListName}</td>
                          <td className="px-4 py-3 text-xs">{rl.course?.programmeName || '—'}</td>
                          <td className="px-4 py-3 text-xs">
                            <Badge variant="primary">{rl.rankListType}</Badge> v{rl.listVersion}
                          </td>
                          <td className="px-4 py-3 tabular-nums">{rl.totalCandidates}</td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewingRankList(rl)}
                            >
                              View Candidates
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* TAB 3: SEAT MATRIX & LIVE VACANCIES */}
      {tab === 'vacancies' && (() => {
        const allVacancies = vacanciesQuery.data || [];
        const q = vacancySearch.trim().toLowerCase();
        const filteredVacancies = allVacancies.filter((off) => {
          if (
            vacancyCourseFilter !== 'ALL' &&
            off.courseOfferingPublicId !== vacancyCourseFilter
          ) {
            return false;
          }
          if (vacancyStatusFilter === 'AVAILABLE' && off.totalVacancy <= 0) return false;
          if (vacancyStatusFilter === 'FULL' && off.totalVacancy > 0) return false;
          if (!q) return true;
          return (
            off.programmeName.toLowerCase().includes(q) ||
            off.programmeCode.toLowerCase().includes(q) ||
            off.pools.some(
              (p) =>
                p.poolName.toLowerCase().includes(q) ||
                p.categoryCode.toLowerCase().includes(q),
            )
          );
        });

        return (
          <div className="space-y-4">
            <Card className="border-slate-200/90 bg-white shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={vacancySearch}
                    onChange={(e) => setVacancySearch(e.target.value)}
                    placeholder="Quick search by Programme Name, Code, or Quota Pool..."
                    className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {vacancySearch && (
                    <button
                      type="button"
                      onClick={() => setVacancySearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    aria-label="Filter by Course"
                    value={vacancyCourseFilter}
                    onChange={(e) => setVacancyCourseFilter(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Courses ({allVacancies.length})</option>
                    {allVacancies.map((v) => (
                      <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                        {v.programmeName} ({v.programmeCode})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Vacancy Status"
                    value={vacancyStatusFilter}
                    onChange={(e) =>
                      setVacancyStatusFilter(e.target.value as 'ALL' | 'AVAILABLE' | 'FULL')
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Vacancy Statuses</option>
                    <option value="AVAILABLE">With Live Vacancy</option>
                    <option value="FULL">Full (0 Vacancy)</option>
                  </select>
                </div>
                {(vacancySearch ||
                  vacancyCourseFilter !== 'ALL' ||
                  vacancyStatusFilter !== 'ALL') && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">
                      Showing <strong className="text-slate-900">{filteredVacancies.length}</strong>{' '}
                      of <strong>{allVacancies.length}</strong> programmes
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVacancySearch('');
                        setVacancyCourseFilter('ALL');
                        setVacancyStatusFilter('ALL');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {vacanciesQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : filteredVacancies.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-foreground-muted">
                  No seat matrices match your search or filter.
                </CardContent>
              </Card>
            ) : (
              filteredVacancies.map((off) => (
                <Card key={off.seatMatrixPublicId}>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {off.programmeName} ({off.programmeCode})
                      </CardTitle>
                      <p className="text-xs text-foreground-muted">
                        Sanctioned Intake: {off.sanctionedIntake} · Additional Seats: {off.additionalSeatTotal} ·
                        Matrix v{off.matrixVersion} ({off.matrixStatus})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Occupied: {off.totalOccupied}</Badge>
                      <Badge variant={off.totalVacancy > 0 ? 'success' : 'muted'}>
                        Live Vacancy: {off.totalVacancy}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-y border-border bg-slate-50 font-semibold uppercase text-foreground-muted">
                          <tr>
                            <th className="px-4 py-2">Pool / Quota</th>
                            <th className="px-4 py-2">Seat Type</th>
                            <th className="px-4 py-2">Approved</th>
                            <th className="px-4 py-2">Central</th>
                            <th className="px-4 py-2">Spot</th>
                            <th className="px-4 py-2">Temp / Perm</th>
                            <th className="px-4 py-2">Vacancy</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {off.pools.map((p, idx) => (
                            <tr key={`${p.poolCode}-${p.categoryCode}-${idx}`}>
                              <td className="px-4 py-2 font-medium">
                                {p.poolName} ({p.categoryCode})
                              </td>
                              <td className="px-4 py-2">
                                <Badge variant={p.seatType === 'ADDITIONAL' ? 'accent' : 'default'}>
                                  {p.seatType}
                                </Badge>
                              </td>
                              <td className="px-4 py-2 tabular-nums">{p.approvedSeats}</td>
                              <td className="px-4 py-2 tabular-nums">{p.centralAllottedOccupied}</td>
                              <td className="px-4 py-2 tabular-nums">{p.spotAllocatedOccupied}</td>
                              <td className="px-4 py-2 tabular-nums">
                                {p.temporaryJoinedCount} / {p.permanentJoinedCount}
                              </td>
                              <td className="px-4 py-2 font-semibold tabular-nums text-primary">
                                {p.vacancy}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        );
      })()}

      {/* TAB 3B: QUOTA-BASED ADMISSIONS (READ-ONLY FROM LEVEL 6 MATRIX) */}
      {tab === 'quotas' && (() => {
        const allQuotas = quotaAdmissionsQuery.data || [];
        const quotaCourses = Array.from(
          new Map(
            allQuotas.map((item) => [
              item.courseOfferingPublicId,
              {
                key: item.courseOfferingPublicId,
                label: `${item.programmeName} (${item.programmeCode})`,
              },
            ]),
          ).values(),
        ).sort((a, b) => a.label.localeCompare(b.label));

        const q = quotaSearch.trim().toLowerCase();
        const filteredQuotas = allQuotas.filter((item) => {
          if (quotaCourseFilter !== 'ALL' && item.courseOfferingPublicId !== quotaCourseFilter) {
            return false;
          }
          if (quotaSeatTypeFilter !== 'ALL' && item.seatType !== quotaSeatTypeFilter) return false;
          if (quotaVacancyFilter === 'AVAILABLE' && item.vacancy <= 0) return false;
          if (quotaVacancyFilter === 'FULL' && item.vacancy > 0) return false;
          if (!q) return true;
          return (
            item.programmeName.toLowerCase().includes(q) ||
            item.programmeCode.toLowerCase().includes(q) ||
            item.poolName.toLowerCase().includes(q) ||
            item.categoryCode.toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-4">
            <Card className="border-slate-200/90 bg-white shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={quotaSearch}
                    onChange={(e) => setQuotaSearch(e.target.value)}
                    placeholder="Quick search by Programme Name, Code, Quota Pool, or Category..."
                    className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {quotaSearch && (
                    <button
                      type="button"
                      onClick={() => setQuotaSearch('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <select
                    aria-label="Filter by Course"
                    value={quotaCourseFilter}
                    onChange={(e) => setQuotaCourseFilter(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Courses ({quotaCourses.length})</option>
                    {quotaCourses.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Seat Type"
                    value={quotaSeatTypeFilter}
                    onChange={(e) =>
                      setQuotaSeatTypeFilter(e.target.value as 'ALL' | 'REGULAR' | 'ADDITIONAL')
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Seat Types</option>
                    <option value="REGULAR">Regular Seats</option>
                    <option value="ADDITIONAL">Additional Seats</option>
                  </select>
                  <select
                    aria-label="Filter by Vacancy"
                    value={quotaVacancyFilter}
                    onChange={(e) =>
                      setQuotaVacancyFilter(e.target.value as 'ALL' | 'AVAILABLE' | 'FULL')
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Vacancies</option>
                    <option value="AVAILABLE">Has Live Vacancy</option>
                    <option value="FULL">Filled (0 Vacancy)</option>
                  </select>
                </div>
                {(quotaSearch ||
                  quotaCourseFilter !== 'ALL' ||
                  quotaSeatTypeFilter !== 'ALL' ||
                  quotaVacancyFilter !== 'ALL') && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">
                      Showing <strong className="text-slate-900">{filteredQuotas.length}</strong> of{' '}
                      <strong>{allQuotas.length}</strong> quota pools
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setQuotaSearch('');
                        setQuotaCourseFilter('ALL');
                        setQuotaSeatTypeFilter('ALL');
                        setQuotaVacancyFilter('ALL');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
              <CardHeader className="border-b border-border bg-slate-50/60">
                <CardTitle className="text-base">
                  Quota-Based Admissions ({filteredQuotas.length} Quota Pools)
                </CardTitle>
                <p className="text-xs text-foreground-muted">
                  Read-only view derived from Level 6 approved reservation matrix and official central/spot allotments.
                </p>
              </CardHeader>
            <CardContent className="p-0">
              {quotaAdmissionsQuery.isLoading ? (
                <div className="p-6">
                  <Skeleton className="h-48 w-full" />
                </div>
              ) : filteredQuotas.length === 0 ? (
                <p className="p-6 text-sm text-foreground-muted">
                  No quota admission records match your search or filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-y border-border bg-slate-50 font-semibold uppercase text-foreground-muted">
                      <tr>
                        <th className="px-4 py-2">Programme</th>
                        <th className="px-4 py-2">Quota / Category</th>
                        <th className="px-4 py-2">Seat Type</th>
                        <th className="px-4 py-2">Approved</th>
                        <th className="px-4 py-2">Central</th>
                        <th className="px-4 py-2">Spot</th>
                        <th className="px-4 py-2">Temp / Perm</th>
                        <th className="px-4 py-2">Total Filled</th>
                        <th className="px-4 py-2">Vacancy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredQuotas.map((item, idx) => (
                        <tr
                          key={`${item.courseOfferingPublicId}-${item.poolCode}-${item.categoryCode}-${idx}`}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="px-4 py-2 font-medium">
                            {item.programmeName}{' '}
                            <span className="font-mono text-foreground-muted">
                              ({item.programmeCode})
                            </span>
                          </td>
                          <td className="px-4 py-2 font-medium">
                            {item.poolName} ({item.categoryCode})
                          </td>
                          <td className="px-4 py-2">
                            <Badge variant={item.seatType === 'ADDITIONAL' ? 'accent' : 'default'}>
                              {item.seatType}
                            </Badge>
                          </td>
                          <td className="px-4 py-2 tabular-nums">{item.approvedQuotaSeats}</td>
                          <td className="px-4 py-2 tabular-nums">{item.centralAllotmentFilled}</td>
                          <td className="px-4 py-2 tabular-nums">{item.spotAdmissionFilled}</td>
                          <td className="px-4 py-2 tabular-nums">
                            {item.temporaryJoined} / {item.permanentJoined}
                          </td>
                          <td className="px-4 py-2 tabular-nums">{item.totalFilled}</td>
                          <td className="px-4 py-2 font-semibold tabular-nums text-primary">
                            {item.vacancy}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* TAB 4: AUTHORISED SPOT ADMISSIONS */}
      {tab === 'spot' && (() => {
        const q = spotSearch.trim().toLowerCase();
        const filteredSessions = (spotSessionsQuery.data || []).filter((s) => {
          if (spotStatusFilter !== 'ALL' && s.status !== spotStatusFilter) return false;
          if (!q) return true;
          return (
            s.title.toLowerCase().includes(q) ||
            s.sessionCode.toLowerCase().includes(q) ||
            (s.approvalOrderReference || '').toLowerCase().includes(q)
          );
        });
        const filteredAllocations = (spotAllocationsQuery.data || []).filter((a) => {
          if (!q) return true;
          return (
            a.allocationReference.toLowerCase().includes(q) ||
            a.studentName.toLowerCase().includes(q) ||
            a.applicationNumber.toLowerCase().includes(q) ||
            a.programmeName.toLowerCase().includes(q) ||
            a.poolCode.toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-4">
            <Card className="border-slate-200/90 bg-white shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="relative sm:col-span-8">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                    <input
                      type="search"
                      value={spotSearch}
                      onChange={(e) => setSpotSearch(e.target.value)}
                      placeholder="Quick search by Spot Session, Order Ref, Student, App #, or Programme..."
                      className="h-11 w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                    />
                    {spotSearch && (
                      <button
                        type="button"
                        onClick={() => setSpotSearch('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      aria-label="Filter by Session Status"
                      value={spotStatusFilter}
                      onChange={(e) => setSpotStatusFilter(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                    >
                      <option value="ALL">All Session Statuses</option>
                      <option value="ACTIVE">Active Sessions</option>
                      <option value="SCHEDULED">Scheduled Sessions</option>
                      <option value="CLOSED">Closed Sessions</option>
                    </select>
                  </div>
                </div>
                {(spotSearch || spotStatusFilter !== 'ALL') && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">
                      Showing <strong>{filteredSessions.length}</strong> sessions ·{' '}
                      <strong>{filteredAllocations.length}</strong> allocations
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSpotSearch('');
                        setSpotStatusFilter('ALL');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  Authorised Spot Admission Sessions ({filteredSessions.length})
                </CardTitle>
                {canConfigureSpot && (
                  <Button size="sm" onClick={() => setSpotSessionModalOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Authorise Spot Session
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {filteredSessions.length === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No spot admission sessions match your search or filter.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredSessions.map((s) => (
                      <div
                        key={s.publicId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"
                      >
                        <div>
                          <p className="font-medium text-sm">
                            {s.title}{' '}
                            <span className="font-mono text-xs text-foreground-muted">
                              ({s.sessionCode})
                            </span>
                          </p>
                          <p className="text-xs text-foreground-muted">
                            Order Ref: {s.approvalOrderReference} · Window:{' '}
                            {new Date(s.startsAt).toLocaleString()} –{' '}
                            {new Date(s.endsAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={s.canAllocateNow ? 'success' : 'muted'}>
                            {s.status} ({s.allocationCount} allocated)
                          </Badge>
                          {!isUniversitySide && s.canAllocateNow && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setActiveSpotSession(s);
                                setSpotAllocForm({
                                  courseOfferingPublicId:
                                    s.courseOffering?.publicId ||
                                    vacanciesQuery.data?.[0]?.courseOfferingPublicId ||
                                    '',
                                  applicationPublicId: '',
                                  poolCode: s.allowedPoolCodes[0] || 'OPEN',
                                  categoryCode: s.allowedPoolCodes[0] || 'OPEN',
                                  remarks: '',
                                });
                              }}
                            >
                              Allocate Spot Seat
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Spot Admission Allocation Register ({filteredAllocations.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredAllocations.length === 0 ? (
                  <p className="text-sm text-foreground-muted">
                    No spot allocations match your search.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-slate-50 font-semibold uppercase text-foreground-muted">
                        <tr>
                          <th className="px-3 py-2">Reference</th>
                          <th className="px-3 py-2">Student</th>
                          <th className="px-3 py-2">Programme</th>
                          <th className="px-3 py-2">Pool</th>
                          <th className="px-3 py-2">Vacancy (Before → After)</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAllocations.map((a) => (
                          <tr key={a.publicId}>
                            <td className="px-3 py-2 font-mono">{a.allocationReference}</td>
                            <td className="px-3 py-2">
                              {a.studentName} ({a.applicationNumber})
                            </td>
                            <td className="px-3 py-2">{a.programmeName}</td>
                            <td className="px-3 py-2">
                              {a.poolCode} / {a.categoryCode}
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {a.vacancyBefore} → {a.vacancyAfter}
                            </td>
                            <td className="px-3 py-2">
                              <Badge variant="success">{a.status}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* TAB 5: TRANSFERS & TRANSFER CERTIFICATES */}
      {tab === 'transfers' && (() => {
        const tq = transferSearch.trim().toLowerCase();
        const filteredTransfers = (transfersQuery.data || []).filter((t) => {
          if (!tq) return true;
          return (
            t.studentName.toLowerCase().includes(tq) ||
            t.applicationNumber.toLowerCase().includes(tq) ||
            (t.approvalReference || '').toLowerCase().includes(tq) ||
            (t.fromCollege?.name || '').toLowerCase().includes(tq) ||
            (t.toCollege?.name || '').toLowerCase().includes(tq)
          );
        });

        const tcq = tcSearch.trim().toLowerCase();
        const filteredTcs = (tcQuery.data || []).filter((tc) => {
          if (tcStatusFilter === 'ACTIVE' && !tc.isActive) return false;
          if (tcStatusFilter === 'SUPERSEDED' && tc.isActive) return false;
          if (!tcq) return true;
          return (
            tc.tcNumber.toLowerCase().includes(tcq) ||
            tc.studentName.toLowerCase().includes(tcq) ||
            tc.applicationNumber.toLowerCase().includes(tcq) ||
            (tc.reason || '').toLowerCase().includes(tcq)
          );
        });

        return (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="space-y-3 border-b border-border bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Official Student Transfers ({filteredTransfers.length})
                  </CardTitle>
                  <div className="flex gap-1">
                    {(['ALL', 'IN', 'OUT'] as const).map((dir) => (
                      <Button
                        key={dir}
                        size="sm"
                        variant={transferDirection === dir ? 'primary' : 'outline'}
                        onClick={() => setTransferDirection(dir)}
                      >
                        {dir === 'ALL' ? 'All' : dir === 'IN' ? 'Transferred-In' : 'Transferred-Out'}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={transferSearch}
                    onChange={(e) => setTransferSearch(e.target.value)}
                    placeholder="Quick search student, app #, college, or ref..."
                    className="h-10 w-full rounded-xl border-2 border-slate-200 bg-white pl-9 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {transferSearch && (
                    <button
                      type="button"
                      onClick={() => setTransferSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1 text-xs font-semibold text-slate-400 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {filteredTransfers.length === 0 ? (
                  <p className="py-4 text-sm text-foreground-muted">
                    No official transfers match your search or filter.
                  </p>
                ) : (
                  <ul className="divide-y divide-border text-sm">
                    {filteredTransfers.map((t) => (
                      <li key={t.publicId} className="py-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">
                            {t.studentName} ({t.applicationNumber})
                          </p>
                          <Badge variant="primary">{t.status}</Badge>
                        </div>
                        <p className="text-xs text-foreground-muted">
                          {t.fromCollege?.name} → {t.toCollege?.name} · Ref: {t.approvalReference}
                        </p>
                        {!isUniversitySide && t.status !== 'COMPLETED' && (
                          <div className="flex gap-2 pt-1">
                            {t.directionForCollege === 'TRANSFER_OUT' && !t.acknowledgedOutAt && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  ackTransferMutation.mutate({ id: t.publicId, direction: 'OUT' })
                                }
                              >
                                Acknowledge Transfer-Out
                              </Button>
                            )}
                            {t.directionForCollege === 'TRANSFER_IN' && !t.acknowledgedInAt && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  ackTransferMutation.mutate({ id: t.publicId, direction: 'IN' })
                                }
                              >
                                Acknowledge Transfer-In
                              </Button>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="space-y-3 border-b border-border bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Transfer Certificate (TC) Register ({filteredTcs.length})
                  </CardTitle>
                  <select
                    value={tcStatusFilter}
                    onChange={(e) =>
                      setTcStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'SUPERSEDED')
                    }
                    className="h-8 rounded-md border border-border bg-white px-2.5 text-xs"
                  >
                    <option value="ALL">All TCs</option>
                    <option value="ACTIVE">Active Only</option>
                    <option value="SUPERSEDED">Superseded</option>
                  </select>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                  <input
                    type="search"
                    value={tcSearch}
                    onChange={(e) => setTcSearch(e.target.value)}
                    placeholder="Quick search TC #, student name, app #, or reason..."
                    className="h-10 w-full rounded-xl border-2 border-slate-200 bg-white pl-9 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/15"
                  />
                  {tcSearch && (
                    <button
                      type="button"
                      onClick={() => setTcSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1 text-xs font-semibold text-slate-400 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {filteredTcs.length === 0 ? (
                  <p className="py-4 text-sm text-foreground-muted">
                    No Transfer Certificates match your search or filter.
                  </p>
                ) : (
                  <ul className="divide-y divide-border text-sm">
                    {filteredTcs.map((tc) => (
                      <li key={tc.publicId} className="py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono font-semibold text-primary">{tc.tcNumber}</p>
                          <div className="flex items-center gap-2">
                            <Badge variant={tc.isActive ? 'success' : 'muted'}>
                              {tc.status} (v{tc.versionNumber})
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewingTc(tc)}
                            >
                              <Printer className="h-3.5 w-3.5" />
                              View / Print
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs font-medium">
                          {tc.studentName} ({tc.applicationNumber}) · Issued {tc.issueDate}
                        </p>
                        <p className="text-xs text-foreground-muted">Reason: {tc.reason}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* TAB 6: INTERNAL MESSAGING WITH UNIVERSITY SECTIONS */}
      {tab === 'messages' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Conversations</CardTitle>
              <Button size="sm" onClick={() => setNewConvOpen(true)}>
                <Mail className="h-3.5 w-3.5" />
                New Message
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {(conversationsQuery.data || []).length === 0 ? (
                <p className="p-4 text-sm text-foreground-muted">No conversations yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {(conversationsQuery.data || []).map((c) => (
                    <li key={c.publicId}>
                      <button
                        type="button"
                        onClick={() => setSelectedConvId(c.publicId)}
                        className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${
                          selectedConvId === c.publicId ? 'bg-primary/5' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-sm truncate">{c.subject}</p>
                          {c.unread && <Badge variant="warning">Unread</Badge>}
                        </div>
                        <p className="text-xs text-foreground-muted">
                          {c.sectionName} · {c.category} · {c.status}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">
                {convDetailsQuery.data ? convDetailsQuery.data.subject : 'Select a Conversation'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedConvId ? (
                <p className="text-sm text-foreground-muted">
                  Choose a thread from the left to read messages and reply.
                </p>
              ) : convDetailsQuery.isLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : convDetailsQuery.data ? (
                <>
                  <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                    {convDetailsQuery.data.messages.map((m) => (
                      <div
                        key={m.publicId}
                        className={`rounded-md border p-3 text-sm ${
                          m.isInternalSectionNote
                            ? 'border-amber-300 bg-amber-50'
                            : m.senderSide === 'COLLEGE'
                              ? 'border-primary/20 bg-primary/5'
                              : 'border-border bg-slate-50'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between text-xs text-foreground-muted">
                          <span className="font-semibold text-foreground">
                            {m.senderName} ({m.senderSide})
                            {m.isInternalSectionNote && ' · Internal Section Note'}
                          </span>
                          <span>{new Date(m.sentAt).toLocaleString()}</span>
                        </div>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!replyBody.trim()) return;
                      replyConvMutation.mutate();
                    }}
                    className="space-y-2 border-t border-border pt-3"
                  >
                    <textarea
                      rows={3}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write a reply..."
                      className="w-full rounded-md border border-border bg-surface p-2.5 text-sm"
                      required
                    />
                    <div className="flex items-center justify-between">
                      {isUniversitySide ? (
                        <label className="flex items-center gap-2 text-xs text-foreground-muted">
                          <input
                            type="checkbox"
                            checked={isInternalNote}
                            onChange={(e) => setIsInternalNote(e.target.checked)}
                          />
                          Internal Section-Only Note (hidden from college)
                        </label>
                      ) : (
                        <span />
                      )}
                      <Button type="submit" size="sm" loading={replyConvMutation.isPending}>
                        <Send className="h-3.5 w-3.5" />
                        Send Reply
                      </Button>
                    </div>
                  </form>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 7: AUDITED REGISTERS & EXPORTS */}
      {tab === 'reports' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">College Admission Registers (Audited CSV Export)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: 'allotted', label: 'Allotted Student Register' },
              { key: 'reported', label: 'Reported Student Register' },
              { key: 'admitted', label: 'Admitted (Temp + Permanent) Register' },
              { key: 'document_verifications', label: 'Document Verification Register' },
              { key: 'defects', label: 'Open Defect Memo Register' },
              { key: 'joining', label: 'Joining Status Register' },
              { key: 'vacancies', label: 'Course-wise Seat Matrix & Vacancy' },
              { key: 'quota_admissions', label: 'Quota-wise Admissions Register' },
              { key: 'transfers', label: 'Transfer-In / Transfer-Out Register' },
              { key: 'transfer_certificates', label: 'Transfer Certificate (TC) Register' },
              { key: 'spot_admissions', label: 'Spot Admission Register' },
              { key: 'staff', label: 'College Staff Register' },
              { key: 'messages', label: 'Section Communication Register' },
            ].map((r) => (
              <div
                key={r.key}
                className="flex items-center justify-between rounded-md border border-border p-3"
              >
                <span className="text-sm font-medium">{r.label}</span>
                <Button size="sm" variant="outline" onClick={() => exportCsvReport(r.key)}>
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* MODAL: VIEW PUBLISHED RANK LIST ENTRIES */}
      <Modal
        open={Boolean(viewingRankList)}
        onClose={() => setViewingRankList(null)}
        title={viewingRankList?.rankListName || 'Rank List Entries'}
        description="Read-only published university rank list for this programme."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-3">
          <Input
            label="Search Candidate"
            placeholder="Application number or student name..."
            value={rlSearch}
            onChange={(e) => setRlSearch(e.target.value)}
          />
          {rankListEntriesQuery.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-slate-50 font-semibold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-3 py-2">Rank</th>
                    <th className="px-3 py-2">Application</th>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Final Index</th>
                    <th className="px-3 py-2">Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(rankListEntriesQuery.data?.items || []).map((e) => (
                    <tr key={e.publicId}>
                      <td className="px-3 py-2 font-semibold tabular-nums">#{e.displayRank}</td>
                      <td className="px-3 py-2 font-mono">{e.applicationNumber}</td>
                      <td className="px-3 py-2">{e.studentName}</td>
                      <td className="px-3 py-2 tabular-nums">{e.finalScore}</td>
                      <td className="px-3 py-2">{e.categoryClaimCode || 'GEN'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      {/* MODAL: VIEW / PRINT OFFICIAL TRANSFER CERTIFICATE */}
      <Modal
        open={Boolean(viewingTc)}
        onClose={() => setViewingTc(null)}
        title={`Transfer Certificate — ${viewingTc?.tcNumber || ''}`}
        description="Official university-formatted Transfer Certificate snapshot."
        maxWidthClass="max-w-2xl"
      >
        {viewingTc && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-white p-6 text-sm space-y-3">
              <div className="border-b border-border pb-3 text-center">
                <p className="text-xs uppercase tracking-wider text-foreground-muted">
                  Kannur University Admission Portal
                </p>
                <h3 className="text-lg font-bold text-foreground">TRANSFER CERTIFICATE</h3>
                <p className="font-mono text-xs text-primary">
                  TC No: {viewingTc.tcNumber} · Version {viewingTc.versionNumber} ({viewingTc.status})
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-foreground-muted">Student Name</p>
                  <p className="font-semibold text-foreground">{viewingTc.studentName}</p>
                </div>
                <div>
                  <p className="text-foreground-muted">Application Number</p>
                  <p className="font-mono font-semibold text-foreground">{viewingTc.applicationNumber}</p>
                </div>
                <div>
                  <p className="text-foreground-muted">Issue Date</p>
                  <p className="font-semibold text-foreground">{viewingTc.issueDate}</p>
                </div>
                <div>
                  <p className="text-foreground-muted">Status</p>
                  <p className="font-semibold text-foreground">
                    {viewingTc.isActive ? 'ACTIVE' : 'SUPERSEDED'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-foreground-muted">Reason for Leaving / TC Issuance</p>
                  <p className="font-medium text-foreground">{viewingTc.reason}</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewingTc(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL: ISSUE TRANSFER CERTIFICATE */}
      <Modal
        open={Boolean(tcTarget)}
        onClose={() => setTcTarget(null)}
        title="Issue Transfer Certificate (TC)"
        description={tcTarget ? `${tcTarget.studentName} (${tcTarget.applicationNumber})` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            issueTcMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Reason for TC Issuance"
            placeholder="e.g., Higher allotment transfer / Student withdrawal"
            value={tcReason}
            onChange={(e) => setTcReason(e.target.value)}
            required
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={tcIsReissue}
              onChange={(e) => setTcIsReissue(e.target.checked)}
            />
            Reissue (supersede existing active TC if one was previously issued)
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setTcTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={issueTcMutation.isPending}>
              Issue TC
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: AUTHORISE SPOT ADMISSION SESSION (UNIVERSITY SECTION) */}
      <Modal
        open={spotSessionModalOpen}
        onClose={() => setSpotSessionModalOpen(false)}
        title="Authorise Spot Admission Session"
        description="Enable a time-bound, university-ordered spot admission window for a college."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createSpotSessionMutation.mutate();
          }}
          className="space-y-3"
        >
          <Select
            label="College"
            value={spotForm.collegePublicId}
            onChange={(e) => setSpotForm({ ...spotForm, collegePublicId: e.target.value })}
            required
          >
            <option value="">Select college...</option>
            {(collegesListQuery.data?.items || []).map((c) => (
              <option key={c.publicId} value={c.publicId}>
                {c.name} ({c.collegeCode})
              </option>
            ))}
          </Select>
          <Input
            label="Session Title"
            placeholder="e.g., UG Spot Admission Round 1"
            value={spotForm.title}
            onChange={(e) => setSpotForm({ ...spotForm, title: e.target.value })}
            required
          />
          <Input
            label="University Approval Order Reference"
            placeholder="e.g., KU/ACAD/SPOT/2026/001"
            value={spotForm.approvalOrderReference}
            onChange={(e) =>
              setSpotForm({ ...spotForm, approvalOrderReference: e.target.value })
            }
            required
          />
          <Input
            label="Allowed Pool Codes (comma-separated)"
            value={spotForm.allowedPoolCodes}
            onChange={(e) => setSpotForm({ ...spotForm, allowedPoolCodes: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Starts At"
              type="datetime-local"
              value={spotForm.startsAt}
              onChange={(e) => setSpotForm({ ...spotForm, startsAt: e.target.value })}
              required
            />
            <Input
              label="Ends At"
              type="datetime-local"
              value={spotForm.endsAt}
              onChange={(e) => setSpotForm({ ...spotForm, endsAt: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSpotSessionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={createSpotSessionMutation.isPending}>
              Authorise &amp; Activate
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: ALLOCATE SPOT SEAT (COLLEGE) */}
      <Modal
        open={Boolean(activeSpotSession)}
        onClose={() => setActiveSpotSession(null)}
        title={`Spot Seat Allocation — ${activeSpotSession?.sessionCode || ''}`}
        description="Server validates live vacancy with row-level lock before allocating."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            allocateSpotMutation.mutate();
          }}
          className="space-y-3"
        >
          <Select
            label="Course Offering"
            value={spotAllocForm.courseOfferingPublicId}
            onChange={(e) =>
              setSpotAllocForm({ ...spotAllocForm, courseOfferingPublicId: e.target.value })
            }
            required
          >
            <option value="">Select offering...</option>
            {(vacanciesQuery.data || []).map((v) => (
              <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                {v.programmeName} (Vacancy: {v.totalVacancy})
              </option>
            ))}
          </Select>
          <Select
            label="Eligible Candidate (from Published Rank List)"
            value={spotAllocForm.applicationPublicId}
            onChange={(e) =>
              setSpotAllocForm({ ...spotAllocForm, applicationPublicId: e.target.value })
            }
            required
          >
            <option value="">Select eligible candidate...</option>
            {(spotCandidatesQuery.data || [])
              .filter((c) => c.applicationPublicId)
              .map((c) => (
                <option key={c.rankListEntryPublicId} value={c.applicationPublicId!}>
                  #{c.rankPosition} · {c.studentName} ({c.applicationNumber}) — Score {c.finalScore}
                </option>
              ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Pool Code"
              value={spotAllocForm.poolCode}
              onChange={(e) =>
                setSpotAllocForm({ ...spotAllocForm, poolCode: e.target.value.toUpperCase() })
              }
              required
            />
            <Input
              label="Category Code"
              value={spotAllocForm.categoryCode}
              onChange={(e) =>
                setSpotAllocForm({
                  ...spotAllocForm,
                  categoryCode: e.target.value.toUpperCase(),
                })
              }
            />
          </div>
          <Input
            label="Remarks (Optional)"
            value={spotAllocForm.remarks}
            onChange={(e) => setSpotAllocForm({ ...spotAllocForm, remarks: e.target.value })}
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveSpotSession(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={allocateSpotMutation.isPending}>
              Confirm Spot Allocation
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: NEW CONVERSATION */}
      <Modal
        open={newConvOpen}
        onClose={() => setNewConvOpen(false)}
        title="New Message with University Section"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createConvMutation.mutate();
          }}
          className="space-y-3"
        >
          {isUniversitySide && (
            <Select
              label="College"
              value={convForm.collegePublicId}
              onChange={(e) => setConvForm({ ...convForm, collegePublicId: e.target.value })}
              required
            >
              <option value="">Select college...</option>
              {(collegesListQuery.data?.items || []).map((c) => (
                <option key={c.publicId} value={c.publicId}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <Input
            label="University Section"
            value={convForm.sectionName}
            onChange={(e) => setConvForm({ ...convForm, sectionName: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={convForm.category}
              onChange={(e) => setConvForm({ ...convForm, category: e.target.value })}
            >
              <option value="GENERAL_ENQUIRY">General Enquiry</option>
              <option value="DOCUMENT_ISSUE">Document Issue</option>
              <option value="DEFECT_ESCALATION">Defect Escalation</option>
              <option value="SEAT_MATRIX_VACANCY">Seat Matrix / Vacancy</option>
              <option value="TRANSFER">Transfer</option>
              <option value="SPOT_ADMISSION">Spot Admission</option>
              <option value="APPLICATION_CORRECTION">Application Correction</option>
              <option value="TECHNICAL_ISSUE">Technical Issue</option>
            </Select>
            <Select
              label="Priority"
              value={convForm.priority}
              onChange={(e) => setConvForm({ ...convForm, priority: e.target.value })}
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>
          <Input
            label="Subject"
            value={convForm.subject}
            onChange={(e) => setConvForm({ ...convForm, subject: e.target.value })}
            required
          />
          <textarea
            rows={4}
            value={convForm.body}
            onChange={(e) => setConvForm({ ...convForm, body: e.target.value })}
            placeholder="Write your message..."
            className="w-full rounded-md border border-border bg-surface p-2.5 text-sm"
            required
          />
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setNewConvOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createConvMutation.isPending}>
              Send Message
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
