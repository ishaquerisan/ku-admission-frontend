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
import {
  postAllotmentApi,
  type QuotaProposalItem,
} from '@/features/post-allotment/api/post-allotment.api';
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
  const canProposeQuota = hasPermission(user, PERMISSIONS.COLLEGE_QUOTA_PROPOSE);
  const canDecideQuota = hasPermission(user, PERMISSIONS.SECTION_QUOTA_DECIDE);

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

  // Quota-based admissions search, filter & propose modal state
  const [quotaSearch, setQuotaSearch] = React.useState('');
  const [quotaCourseFilter, setQuotaCourseFilter] = React.useState('ALL');
  const [quotaSeatTypeFilter, setQuotaSeatTypeFilter] = React.useState<string>('ALL');
  const [quotaVacancyFilter, setQuotaVacancyFilter] = React.useState<'ALL' | 'AVAILABLE' | 'FULL'>('ALL');
  const [proposeQuotaOpen, setProposeQuotaOpen] = React.useState(false);
  const [quotaCandidateSearch, setQuotaCandidateSearch] = React.useState('');
  const [quotaProposalForm, setQuotaProposalForm] = React.useState({
    courseOfferingPublicId: '',
    poolKey: '',
    applicationPublicId: '',
    policyOrderReference: '',
    evidenceReference: '',
    studentConsentRecorded: true,
  });
  const [quotaVerifyChecks, setQuotaVerifyChecks] = React.useState({
    detailsVerified: false,
    originalsVerified: false,
  });

  // Quota proposal verification & approval modal state (University / Section)
  const [reviewingQuota, setReviewingQuota] = React.useState<QuotaProposalItem | null>(null);
  const [reviewVerifyChecks, setReviewVerifyChecks] = React.useState({
    identityAndAcademicVerified: false,
    quotaAndDocumentsVerified: false,
  });
  const [reviewDecisionRemarks, setReviewDecisionRemarks] = React.useState('');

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
    allowedPoolCodes: 'OPEN_MERIT,OPEN,SEBC,SC,ST',
    startsAt: new Date().toISOString().slice(0, 16),
    endsAt: new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 16),
  });
  const [activeSpotSession, setActiveSpotSession] = React.useState<SpotSessionItem | null>(null);
  const [spotCandidateSearch, setSpotCandidateSearch] = React.useState('');
  const [spotVerifyChecks, setSpotVerifyChecks] = React.useState({
    detailsVerified: false,
    originalsVerified: false,
  });
  const [spotAllocForm, setSpotAllocForm] = React.useState({
    courseOfferingPublicId: '',
    applicationPublicId: '',
    poolCode: '',
    categoryCode: '',
    seatType: 'REGULAR',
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
    enabled: tab === 'vacancies' || tab === 'spot' || tab === 'students' || proposeQuotaOpen,
  });

  const quotaProposalsQuery = useQuery({
    queryKey: ['college-ops', 'quota-proposals', collegeParam],
    queryFn: () => postAllotmentApi.listQuotaProposals(collegeParam),
    enabled: tab === 'quotas',
  });

  const activeSpecialRoutesQuery = useQuery({
    queryKey: ['college-ops', 'active-special-routes'],
    queryFn: postAllotmentApi.listActiveSpecialRoutes,
    enabled: tab === 'quotas' || proposeQuotaOpen,
  });

  const quotaCandidatesQuery = useQuery({
    queryKey: [
      'college-ops',
      'quota-candidates',
      quotaProposalForm.courseOfferingPublicId,
      quotaCandidateSearch,
    ],
    queryFn: () =>
      postAllotmentApi.searchQuotaCandidates({
        courseOfferingPublicId: quotaProposalForm.courseOfferingPublicId,
        search: quotaCandidateSearch,
      }),
    enabled:
      proposeQuotaOpen &&
      canProposeQuota &&
      Boolean(quotaProposalForm.courseOfferingPublicId),
  });

  const quotaDossierQuery = useQuery({
    queryKey: ['college-ops', 'quota-dossier', quotaProposalForm.applicationPublicId],
    queryFn: () =>
      postAllotmentApi.getQuotaCandidateDossier(quotaProposalForm.applicationPublicId),
    enabled: proposeQuotaOpen && Boolean(quotaProposalForm.applicationPublicId),
  });

  const reviewQuotaDossierQuery = useQuery({
    queryKey: ['college-ops', 'review-quota-dossier', reviewingQuota?.applicationPublicId],
    queryFn: () =>
      postAllotmentApi.getQuotaCandidateDossier(reviewingQuota!.applicationPublicId!),
    enabled: Boolean(reviewingQuota?.applicationPublicId),
  });

  const decideQuotaProposalMutation = useMutation({
    mutationFn: ({
      proposalPublicId,
      action,
      remarks,
    }: {
      proposalPublicId: string;
      action: 'APPROVE' | 'REJECT';
      remarks: string;
    }) => postAllotmentApi.decideQuotaProposal(proposalPublicId, { action, remarks }),
    onSuccess: (_, vars) => {
      toast.success(
        vars.action === 'APPROVE'
          ? 'Quota admission verified and approved successfully.'
          : 'Quota proposal rejected.',
      );
      setReviewingQuota(null);
      setReviewDecisionRemarks('');
      setReviewVerifyChecks({
        identityAndAcademicVerified: false,
        quotaAndDocumentsVerified: false,
      });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'quota-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'vacancies'] });
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'students'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const selectedQuotaCourseVacancy = (vacanciesQuery.data || []).find(
    (v) => v.courseOfferingPublicId === quotaProposalForm.courseOfferingPublicId,
  );
  const availableCollegeQuotaOptions = React.useMemo(() => {
    const matrixPools = selectedQuotaCourseVacancy?.pools || [];
    const activeRoutes = activeSpecialRoutesQuery.data || [];
    const existingProposals = quotaProposalsQuery.data || [];
    const courseName = selectedQuotaCourseVacancy?.programmeName || '';

    const expandQuotaAliases = (code: string): string[] => {
      const c = code.trim().toUpperCase();
      if (c === 'SPORTS' || c === 'ADD_SPORTS') return ['SPORTS', 'ADD_SPORTS'];
      if (c === 'COMMUNITY' || c === 'COMMUNITY_MINORITY') {
        return ['COMMUNITY', 'COMMUNITY_MINORITY'];
      }
      if (c === 'MANAGEMENT') return ['MANAGEMENT'];
      if (c === 'DISABILITY' || c === 'PWBD' || c === 'ADD_PWBD') {
        return ['DISABILITY', 'PWBD', 'ADD_PWBD'];
      }
      if (c === 'ISLAND_REMOTE' || c === 'ISLAND_NOMINEE' || c === 'ADD_ISLAND') {
        return ['ISLAND_REMOTE', 'ISLAND_NOMINEE', 'ADD_ISLAND'];
      }
      if (c === 'EWS' || c === 'ADD_EWS') return ['EWS', 'ADD_EWS'];
      if (c === 'TRANSGENDER' || c === 'ADD_TRANSGENDER') {
        return ['TRANSGENDER', 'ADD_TRANSGENDER'];
      }
      return [c];
    };

    return activeRoutes
      .map((route) => {
        const poolCode = (route.seatPoolCode || route.routeCategory).toUpperCase();
        const categoryCode = route.routeCategory.toUpperCase();
        const routeAliases = new Set([
          ...expandQuotaAliases(poolCode),
          ...expandQuotaAliases(categoryCode),
        ]);
        const matched = matrixPools.find((p) => {
          const pPool = p.poolCode.toUpperCase();
          const pCat = p.categoryCode.toUpperCase();
          return routeAliases.has(pPool) || routeAliases.has(pCat);
        });

        // Strict Seat Matrix enforcement for ALL quotas (Sports, Management, Community, etc.)
        if (!matched || matched.approvedSeats <= 0) {
          return null;
        }

        const usedInCourse = existingProposals.filter(
          (qp) =>
            qp.programmeName === courseName &&
            qp.poolCode.toUpperCase() === matched.poolCode.toUpperCase() &&
            ['SUBMITTED', 'APPROVED'].includes(qp.status),
        ).length;

        const maxSeats = matched.approvedSeats;
        const remainingSeats = Math.max(0, matched.vacancy - usedInCourse);

        return {
          poolCode: matched.poolCode,
          categoryCode: matched.categoryCode,
          seatType: matched.seatType,
          policyOrderReference: route.policyOrderReference,
          routeCode: route.routeCode,
          remainingSeats,
          maxSeats,
          label: `${route.routeCategory} — ${route.routeName} (${route.routeCode}) · Remaining: ${remainingSeats} / ${maxSeats}`,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [selectedQuotaCourseVacancy, activeSpecialRoutesQuery.data, quotaProposalsQuery.data]);

  const createQuotaProposalMutation = useMutation({
    mutationFn: () => {
      const selected = availableCollegeQuotaOptions.find(
        (p) => `${p.poolCode}|${p.categoryCode}|${p.seatType}` === quotaProposalForm.poolKey,
      );
      if (!selected) {
        throw new Error('Select a valid quota category (Sports, Management, Community, etc.).');
      }
      return postAllotmentApi.createQuotaProposal({
        courseOfferingPublicId: quotaProposalForm.courseOfferingPublicId,
        applicationPublicId: quotaProposalForm.applicationPublicId,
        poolCode: selected.poolCode,
        categoryCode: selected.categoryCode,
        seatType: selected.seatType,
        policyOrderReference: quotaProposalForm.policyOrderReference.trim(),
        studentConsentRecorded: quotaProposalForm.studentConsentRecorded,
        evidenceReference: quotaProposalForm.evidenceReference.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success(
        'Quota admission submitted! It is now visible below and queued for University Section approval.',
      );
      setProposeQuotaOpen(false);
      setQuotaProposalForm({
        courseOfferingPublicId: '',
        poolKey: '',
        applicationPublicId: '',
        policyOrderReference: '',
        evidenceReference: '',
        studentConsentRecorded: true,
      });
      setQuotaCandidateSearch('');
      queryClient.invalidateQueries({ queryKey: ['college-ops', 'quota-proposals'] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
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
      spotCandidateSearch,
    ],
    queryFn: () =>
      collegeOperationsApi.getSpotCandidates(activeSpotSession!.publicId, {
        courseOfferingPublicId: spotAllocForm.courseOfferingPublicId || undefined,
        search: spotCandidateSearch.trim() || undefined,
      }),
    enabled: Boolean(activeSpotSession?.publicId),
  });

  const spotDossierQuery = useQuery({
    queryKey: [
      'college-ops',
      'spot-candidate-dossier',
      activeSpotSession?.publicId,
      spotAllocForm.applicationPublicId,
    ],
    queryFn: () =>
      collegeOperationsApi.getSpotCandidateDossier(
        activeSpotSession!.publicId,
        spotAllocForm.applicationPublicId,
      ),
    enabled: Boolean(
      activeSpotSession?.publicId && spotAllocForm.applicationPublicId,
    ),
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
        seatType: spotAllocForm.seatType || 'REGULAR',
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

      {/* TAB 3B: QUOTA-BASED ADMISSIONS (ADMITTED / PROPOSED QUOTA STUDENTS ONLY) */}
      {tab === 'quotas' && (() => {
        const allQuotaStudents = quotaProposalsQuery.data || [];
        const quotaCourses = Array.from(
          new Set(allQuotaStudents.map((item) => item.programmeName).filter(Boolean)),
        ).sort();
        const quotaTypes = Array.from(
          new Set(allQuotaStudents.map((item) => item.poolCode).filter(Boolean)),
        ).sort();

        const q = quotaSearch.trim().toLowerCase();
        const filteredQuotaStudents = allQuotaStudents.filter((item) => {
          if (quotaCourseFilter !== 'ALL' && item.programmeName !== quotaCourseFilter) {
            return false;
          }
          if (
            quotaSeatTypeFilter !== 'ALL' &&
            item.poolCode.toUpperCase() !== quotaSeatTypeFilter
          ) {
            return false;
          }
          if (quotaVacancyFilter === 'AVAILABLE' && item.status !== 'APPROVED') return false;
          if (quotaVacancyFilter === 'FULL' && item.status !== 'SUBMITTED') return false;
          if (!q) return true;
          return (
            item.studentName.toLowerCase().includes(q) ||
            item.applicationNumber.toLowerCase().includes(q) ||
            item.programmeName.toLowerCase().includes(q) ||
            item.poolCode.toLowerCase().includes(q) ||
            item.proposalReference.toLowerCase().includes(q) ||
            (item.policyOrderReference || '').toLowerCase().includes(q)
          );
        });

        const activeRoutes = activeSpecialRoutesQuery.data || [];

        return (
          <div className="space-y-4">
            {/* Active University Special Routes Banner (Controlled by Super Admin) */}
            {activeSpecialRoutesQuery.isLoading ? (
              <Skeleton className="h-14 w-full" />
            ) : activeRoutes.length === 0 ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="font-bold">
                  No Special Quota Routes (Sports / Community / Management) are Currently ACTIVE
                </p>
                <p className="mt-0.5 text-amber-900">
                  Quota-based admission is controlled by Super Admin in{' '}
                  <strong>Section Administration → Special Routes</strong>. Once Super Admin activates a route (e.g., Sports or Community), it will automatically appear here for your college.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-emerald-950">
                    Active University Quota Routes:
                  </span>
                  {activeRoutes.map((r) => (
                    <Badge key={r.publicId} variant="success">
                      {r.routeCategory} · {r.routeName} ({r.routeCode})
                    </Badge>
                  ))}
                </div>
                <span className="text-[11px] text-emerald-800">
                  Enabled by Super Admin (Special Routes)
                </span>
              </div>
            )}

            <Card className="border-slate-200/90 bg-white shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
                    <input
                      type="search"
                      value={quotaSearch}
                      onChange={(e) => setQuotaSearch(e.target.value)}
                      placeholder="Quick search by Student Name, Application #, Course, Quota (Sports/Management/Community), or Order Ref..."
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
                  {!isUniversitySide && canProposeQuota && (
                    <Button
                      size="sm"
                      className="h-11 rounded-xl px-4"
                      disabled={activeRoutes.length === 0}
                      title={
                        activeRoutes.length === 0
                          ? 'No active Special Quota Route enabled by Super Admin'
                          : undefined
                      }
                      onClick={() => setProposeQuotaOpen(true)}
                    >
                      <Plus className="h-4 w-4" />
                      Propose Quota Student
                    </Button>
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
                    {quotaCourses.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Quota Type"
                    value={quotaSeatTypeFilter}
                    onChange={(e) => setQuotaSeatTypeFilter(e.target.value as any)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Quotas (Sports / Management / Community / Special)</option>
                    {Array.from(
                      new Set(['SPORTS', 'MANAGEMENT', 'COMMUNITY', 'SPECIAL', ...quotaTypes]),
                    ).map((qt) => (
                      <option key={qt} value={qt}>
                        {qt}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Approval Status"
                    value={quotaVacancyFilter}
                    onChange={(e) =>
                      setQuotaVacancyFilter(e.target.value as 'ALL' | 'AVAILABLE' | 'FULL')
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="AVAILABLE">Approved / Admitted</option>
                    <option value="FULL">Submitted (Pending Approval)</option>
                  </select>
                </div>

                {(quotaSearch ||
                  quotaCourseFilter !== 'ALL' ||
                  quotaSeatTypeFilter !== 'ALL' ||
                  quotaVacancyFilter !== 'ALL') && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-600">
                      Showing <strong className="text-slate-900">{filteredQuotaStudents.length}</strong> of{' '}
                      <strong>{allQuotaStudents.length}</strong> quota students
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
                  Quota-Based Admitted &amp; Proposed Students ({filteredQuotaStudents.length})
                </CardTitle>
                <p className="text-xs text-foreground-muted">
                  Students admitted or proposed under Sports, Management, Community, Cultural, PwD, and Special Quotas.
                </p>
              </CardHeader>
              <CardContent className="p-0">
                {quotaProposalsQuery.isLoading ? (
                  <div className="p-6">
                    <Skeleton className="h-48 w-full" />
                  </div>
                ) : filteredQuotaStudents.length === 0 ? (
                  <p className="p-6 text-sm text-foreground-muted">
                    No quota-based students found yet. Click <strong>Propose Sports / Management / Community Student</strong> above to submit a quota student.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-y border-border bg-slate-50 font-semibold uppercase text-foreground-muted">
                        <tr>
                          <th className="px-4 py-2.5">Proposal Ref</th>
                          <th className="px-4 py-2.5">Student &amp; Application</th>
                          <th className="px-4 py-2.5">Programme</th>
                          <th className="px-4 py-2.5">Quota Category</th>
                          <th className="px-4 py-2.5">Order / Evidence Ref</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Submitted At</th>
                          {isUniversitySide && canDecideQuota && (
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredQuotaStudents.map((item) => (
                          <tr key={item.publicId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-2.5 font-mono font-semibold text-primary">
                              {item.proposalReference}
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-slate-900">{item.studentName}</p>
                              <p className="font-mono text-[11px] text-slate-500">
                                {item.applicationNumber}
                              </p>
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-800">
                              {item.programmeName}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge variant="accent">{item.poolCode}</Badge>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">
                              <p className="font-medium">{item.policyOrderReference}</p>
                              {item.decisionRemarks && (
                                <p className="text-[11px] text-slate-500">{item.decisionRemarks}</p>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge
                                variant={
                                  item.status === 'APPROVED'
                                    ? 'success'
                                    : item.status === 'REJECTED'
                                      ? 'danger'
                                      : 'warning'
                                }
                              >
                                {item.status === 'APPROVED' ? 'ADMITTED (APPROVED)' : item.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 tabular-nums text-slate-500">
                              {item.submittedAt
                                ? new Date(item.submittedAt).toLocaleDateString()
                                : '—'}
                            </td>
                            {isUniversitySide && canDecideQuota && (
                              <td className="px-4 py-2.5 text-right">
                                {item.status === 'SUBMITTED' ? (
                                  <Button
                                    size="sm"
                                    variant="accent"
                                    onClick={() => {
                                      setReviewingQuota(item);
                                      setReviewVerifyChecks({
                                        identityAndAcademicVerified: false,
                                        quotaAndDocumentsVerified: false,
                                      });
                                      setReviewDecisionRemarks(
                                        'Verified student details, eligibility, and quota documents. Approved.',
                                      );
                                    }}
                                  >
                                    Verify &amp; Approve
                                  </Button>
                                ) : (
                                  <span className="text-[11px] font-medium text-slate-400">
                                    {item.decidedAt
                                      ? `Decided ${new Date(item.decidedAt).toLocaleDateString()}`
                                      : 'Decided'}
                                  </span>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* VERIFY & APPROVE QUOTA PROPOSAL MODAL */}
            <Modal
              open={Boolean(reviewingQuota)}
              onClose={() => setReviewingQuota(null)}
              title={`Verify & Approve Quota Proposal — ${reviewingQuota?.proposalReference ?? ''}`}
              description="Review the student's dossier and quota claim details, complete the verification checklist, and approve or reject the quota admission."
              maxWidthClass="max-w-3xl"
            >
              {reviewingQuota && (
                <div className="space-y-4">
                  {/* Proposal Summary */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Student &amp; Application
                      </p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {reviewingQuota.studentName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-600">
                        {reviewingQuota.applicationNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        College &amp; Programme
                      </p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {reviewingQuota.programmeName}
                      </p>
                      <p className="text-[11px] text-slate-600">{reviewingQuota.collegeName}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Quota Pool / Category
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge variant="accent">{reviewingQuota.poolCode}</Badge>
                        <Badge variant="muted">{reviewingQuota.seatType}</Badge>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Policy Order / Consent
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {reviewingQuota.policyOrderReference}
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        Student Consent: {reviewingQuota.studentConsentRecorded ? 'Recorded' : 'Not Recorded'}
                      </p>
                    </div>
                  </div>

                  {/* Student Verification Dossier */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Student Verification Dossier
                    </p>
                    {reviewQuotaDossierQuery.isLoading ? (
                      <Skeleton className="h-24 w-full" />
                    ) : reviewQuotaDossierQuery.data ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          <div>
                            <span className="text-slate-500">DOB:</span>{' '}
                            <strong className="text-slate-800">
                              {reviewQuotaDossierQuery.data.student.dateOfBirth || '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Gender:</span>{' '}
                            <strong className="text-slate-800">
                              {reviewQuotaDossierQuery.data.student.gender || '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Mobile:</span>{' '}
                            <strong className="text-slate-800">
                              {reviewQuotaDossierQuery.data.student.mobile || '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Guardian:</span>{' '}
                            <strong className="text-slate-800">
                              {reviewQuotaDossierQuery.data.student.guardianName || '—'}
                            </strong>
                          </div>
                          {reviewQuotaDossierQuery.data.academic && (
                            <>
                              <div>
                                <span className="text-slate-500">Board / Stream:</span>{' '}
                                <strong className="text-slate-800">
                                  {reviewQuotaDossierQuery.data.academic.boardName} ·{' '}
                                  {reviewQuotaDossierQuery.data.academic.streamName}
                                </strong>
                              </div>
                              <div>
                                <span className="text-slate-500">Marks:</span>{' '}
                                <strong className="text-slate-800">
                                  {reviewQuotaDossierQuery.data.academic.totalObtainedMarks ?? '—'} /{' '}
                                  {reviewQuotaDossierQuery.data.academic.totalMaximumMarks ?? '—'} (
                                  {reviewQuotaDossierQuery.data.academic.passingYear})
                                </strong>
                              </div>
                            </>
                          )}
                        </div>

                        {reviewQuotaDossierQuery.data.claims.length > 0 && (
                          <div>
                            <p className="mb-1 font-semibold text-slate-700">
                              Reservation / Quota Claims ({reviewQuotaDossierQuery.data.claims.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {reviewQuotaDossierQuery.data.claims.map((cl) => (
                                <Badge key={cl.publicId} variant="muted">
                                  {cl.claimType}: {cl.claimCode}
                                  {cl.certificateNumber ? ` (${cl.certificateNumber})` : ''}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {reviewQuotaDossierQuery.data.documents.length > 0 && (
                          <div>
                            <p className="mb-1 font-semibold text-slate-700">
                              Uploaded Documents ({reviewQuotaDossierQuery.data.documents.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {reviewQuotaDossierQuery.data.documents.map((doc) => (
                                <span
                                  key={doc.publicId}
                                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                                >
                                  {doc.documentCode} — {doc.originalFileName}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-500">
                        Dossier details unavailable for this application.
                      </p>
                    )}
                  </div>

                  {/* Mandatory Verification Checklist before Approval */}
                  <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs">
                    <p className="font-bold text-teal-950">
                      Verification Checklist (Required to Enable Approval)
                    </p>
                    <label className="flex cursor-pointer items-start gap-2 text-slate-800">
                      <input
                        type="checkbox"
                        checked={reviewVerifyChecks.identityAndAcademicVerified}
                        onChange={(e) =>
                          setReviewVerifyChecks((prev) => ({
                            ...prev,
                            identityAndAcademicVerified: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 text-accent focus:ring-accent"
                      />
                      <span>
                        I have verified the student&apos;s identity, academic eligibility, and qualifying marks.
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2 text-slate-800">
                      <input
                        type="checkbox"
                        checked={reviewVerifyChecks.quotaAndDocumentsVerified}
                        onChange={(e) =>
                          setReviewVerifyChecks((prev) => ({
                            ...prev,
                            quotaAndDocumentsVerified: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 text-accent focus:ring-accent"
                      />
                      <span>
                        I have verified the quota category ({reviewingQuota.poolCode}), policy order reference, and supporting certificates.
                      </span>
                    </label>
                  </div>

                  {/* Decision Remarks */}
                  <Input
                    label="Verification / Decision Remarks *"
                    placeholder="Enter verification notes or rejection reason..."
                    value={reviewDecisionRemarks}
                    onChange={(e) => setReviewDecisionRemarks(e.target.value)}
                  />

                  {/* Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <Button
                      variant="danger"
                      loading={decideQuotaProposalMutation.isPending}
                      disabled={!reviewDecisionRemarks.trim()}
                      onClick={() =>
                        decideQuotaProposalMutation.mutate({
                          proposalPublicId: reviewingQuota.publicId,
                          action: 'REJECT',
                          remarks: reviewDecisionRemarks.trim(),
                        })
                      }
                    >
                      Reject Proposal
                    </Button>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" onClick={() => setReviewingQuota(null)}>
                        Cancel
                      </Button>
                      <Button
                        loading={decideQuotaProposalMutation.isPending}
                        disabled={
                          !reviewVerifyChecks.identityAndAcademicVerified ||
                          !reviewVerifyChecks.quotaAndDocumentsVerified ||
                          !reviewDecisionRemarks.trim()
                        }
                        title={
                          !reviewVerifyChecks.identityAndAcademicVerified ||
                          !reviewVerifyChecks.quotaAndDocumentsVerified
                            ? 'Complete both verification checkboxes to enable approval'
                            : undefined
                        }
                        onClick={() =>
                          decideQuotaProposalMutation.mutate({
                            proposalPublicId: reviewingQuota.publicId,
                            action: 'APPROVE',
                            remarks: reviewDecisionRemarks.trim(),
                          })
                        }
                      >
                        Approve Quota Admission
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Modal>

            <Modal
              open={proposeQuotaOpen}
              onClose={() => setProposeQuotaOpen(false)}
              title="Quota-Based Admission & Pre-Admission Verification"
              description="Step 1: Search & select an eligible candidate. Step 2: Verify student details, marks & original documents. Step 3: Select Quota Category (Sports / Management / Community / Special) and submit."
              maxWidthClass="max-w-4xl"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quotaVerifyChecks.detailsVerified || !quotaVerifyChecks.originalsVerified) {
                    toast.error(
                      'Please verify student details and original quota documents before submitting.',
                    );
                    return;
                  }
                  createQuotaProposalMutation.mutate();
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* LEFT: COURSE + CANDIDATE SEARCH & CLICKABLE LIST */}
                  <div className="space-y-3 lg:col-span-5">
                    <Select
                      label="1. Course Offering"
                      value={quotaProposalForm.courseOfferingPublicId}
                      onChange={(e) => {
                        setQuotaVerifyChecks({ detailsVerified: false, originalsVerified: false });
                        setQuotaProposalForm({
                          ...quotaProposalForm,
                          courseOfferingPublicId: e.target.value,
                          applicationPublicId: '',
                          poolKey: '',
                        });
                      }}
                      required
                    >
                      <option value="">Select offering...</option>
                      {(vacanciesQuery.data || []).map((v) => (
                        <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                          {v.programmeName} ({v.programmeCode})
                        </option>
                      ))}
                    </Select>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        2. Search Eligible Student (Name or Application No.)
                      </label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                        <input
                          type="search"
                          value={quotaCandidateSearch}
                          onChange={(e) => setQuotaCandidateSearch(e.target.value)}
                          placeholder="Type name or KU-2026-S..."
                          className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto rounded-md border border-border divide-y divide-border">
                      {!quotaProposalForm.courseOfferingPublicId ? (
                        <p className="p-3 text-xs text-foreground-muted">
                          Select a Course Offering above to view eligible students who applied for that course.
                        </p>
                      ) : quotaCandidatesQuery.isLoading ? (
                        <div className="p-3">
                          <Skeleton className="h-24 w-full" />
                        </div>
                      ) : (quotaCandidatesQuery.data || []).length === 0 ? (
                        <p className="p-3 text-xs text-foreground-muted">
                          No eligible unjoined candidates found for this course.
                        </p>
                      ) : (
                        (quotaCandidatesQuery.data || []).map((c) => {
                          const isSelected =
                            quotaProposalForm.applicationPublicId === c.applicationPublicId;
                          return (
                            <button
                              key={c.applicationPublicId}
                              type="button"
                              onClick={() => {
                                setQuotaVerifyChecks({
                                  detailsVerified: false,
                                  originalsVerified: false,
                                });
                                setQuotaProposalForm({
                                  ...quotaProposalForm,
                                  applicationPublicId: c.applicationPublicId,
                                });
                              }}
                              className={`w-full px-3 py-2.5 text-left transition-colors ${
                                isSelected
                                  ? 'bg-primary/10 border-l-2 border-l-primary'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-semibold text-foreground">
                                  #{c.rankPosition} · {c.studentName}
                                </span>
                                <Badge variant="default" className="text-[10px]">
                                  {c.categoryClaimCode || 'GEN'}
                                </Badge>
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] text-foreground-muted">
                                {c.applicationNumber} · Index {c.finalScore}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* RIGHT: STUDENT DOSSIER, PRE-ADMISSION VERIFICATION & QUOTA CATEGORY */}
                  <div className="space-y-3 lg:col-span-7">
                    {!quotaProposalForm.applicationPublicId ? (
                      <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-md border border-dashed border-border bg-slate-50/50 p-6 text-center">
                        <ShieldCheck className="mb-2 h-8 w-8 text-foreground-muted" />
                        <p className="text-sm font-medium text-foreground">
                          Select a Student to Inspect Details &amp; Documents
                        </p>
                        <p className="mt-1 max-w-sm text-xs text-foreground-muted">
                          Search and click a candidate on the left to verify their profile, marks,
                          claims, and uploaded documents before submitting a Sports / Management /
                          Community / Special quota admission.
                        </p>
                      </div>
                    ) : quotaDossierQuery.isLoading ? (
                      <Skeleton className="h-64 w-full" />
                    ) : quotaDossierQuery.data ? (
                      <div className="space-y-3">
                        {/* Personal & Contact Summary */}
                        <div className="space-y-2 rounded-md border border-border bg-slate-50/60 p-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                {quotaDossierQuery.data.student.fullName}
                              </p>
                              <p className="font-mono text-xs text-foreground-muted">
                                {quotaDossierQuery.data.student.applicationNumber} · DOB:{' '}
                                {quotaDossierQuery.data.student.dateOfBirth || '—'} ·{' '}
                                {quotaDossierQuery.data.student.gender || '—'}
                              </p>
                            </div>
                            <Badge variant="primary">
                              {quotaDossierQuery.data.student.applicationStatus}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <p>
                              <strong>Mobile:</strong>{' '}
                              {quotaDossierQuery.data.student.mobile || '—'}
                            </p>
                            <p>
                              <strong>Email:</strong> {quotaDossierQuery.data.student.email || '—'}
                            </p>
                            <p>
                              <strong>Guardian:</strong>{' '}
                              {quotaDossierQuery.data.student.guardianName || '—'}
                            </p>
                            <p>
                              <strong>Guardian Ph:</strong>{' '}
                              {quotaDossierQuery.data.student.guardianMobile || '—'}
                            </p>
                          </div>
                        </div>

                        {/* Qualifying Academic Details */}
                        {quotaDossierQuery.data.academic && (
                          <div className="space-y-2 rounded-md border border-border p-3 text-xs">
                            <p className="font-semibold text-foreground">
                              Qualifying Exam: {quotaDossierQuery.data.academic.boardName} (
                              {quotaDossierQuery.data.academic.streamName})
                            </p>
                            <p className="text-foreground-muted">
                              Reg No: {quotaDossierQuery.data.academic.registerNumber} · Year:{' '}
                              {quotaDossierQuery.data.academic.passingYear} · Attempts:{' '}
                              {quotaDossierQuery.data.academic.attemptCount} · Total:{' '}
                              <strong>
                                {quotaDossierQuery.data.academic.totalObtainedMarks ?? '—'} /{' '}
                                {quotaDossierQuery.data.academic.totalMaximumMarks ?? '—'}
                              </strong>
                            </p>
                            {quotaDossierQuery.data.academic.subjects.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {quotaDossierQuery.data.academic.subjects.map((sub, i) => (
                                  <span
                                    key={i}
                                    className="rounded border border-border bg-slate-50 px-2 py-0.5 text-[11px]"
                                  >
                                    {sub.subjectName}: <strong>{sub.obtainedMarks}</strong>/
                                    {sub.maximumMarks}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Claims & Uploaded Documents */}
                        <div className="space-y-2 rounded-md border border-border p-3 text-xs">
                          <p className="font-semibold text-foreground">
                            Claims &amp; Uploaded Documents (
                            {quotaDossierQuery.data.documents.length})
                          </p>
                          {quotaDossierQuery.data.claims.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {quotaDossierQuery.data.claims.map((cl) => (
                                <Badge key={cl.publicId} variant="accent">
                                  {cl.claimType}: {cl.claimCode}
                                  {cl.certificateNumber ? ` (${cl.certificateNumber})` : ''}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {quotaDossierQuery.data.documents.length === 0 ? (
                            <p className="text-foreground-muted">
                              No uploaded documents on file — inspect physical originals carefully.
                            </p>
                          ) : (
                            <ul className="divide-y divide-border rounded border border-border bg-white">
                              {quotaDossierQuery.data.documents.map((doc) => (
                                <li
                                  key={doc.publicId}
                                  className="flex items-center justify-between px-2.5 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-foreground">
                                      {doc.documentCode} — {doc.originalFileName}
                                    </p>
                                    <p className="text-[10px] text-foreground-muted">
                                      {(doc.fileSizeBytes / 1024).toFixed(1)} KB · Uploaded{' '}
                                      {new Date(doc.uploadedAt).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <Badge variant="default">On File</Badge>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {/* Mandatory Pre-Admission Verification Checkboxes */}
                        <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50/60 p-3 text-xs">
                          <p className="font-semibold text-amber-900">
                            3. Mandatory Pre-Admission Verification
                          </p>
                          <label className="flex cursor-pointer items-start gap-2">
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={quotaVerifyChecks.detailsVerified}
                              onChange={(e) =>
                                setQuotaVerifyChecks({
                                  ...quotaVerifyChecks,
                                  detailsVerified: e.target.checked,
                                })
                              }
                            />
                            <span>
                              Verified student identity, qualifying marks, and Sports / Management
                              / Community / Special quota eligibility against original certificates.
                            </span>
                          </label>
                          <label className="flex cursor-pointer items-start gap-2">
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={quotaVerifyChecks.originalsVerified}
                              onChange={(e) =>
                                setQuotaVerifyChecks({
                                  ...quotaVerifyChecks,
                                  originalsVerified: e.target.checked,
                                })
                              }
                            />
                            <span>
                              Physically inspected mandatory original documents (Marklist, TC/CC,
                              Sports/Community/Management quota certificate) and recorded student
                              consent.
                            </span>
                          </label>
                        </div>

                        {/* 4. Active University Quota Route (from Super Admin Special Routes) */}
                        <Select
                          label="4. Active Quota Route (Enabled by Super Admin) *"
                          value={quotaProposalForm.poolKey}
                          onChange={(e) => {
                            const nextKey = e.target.value;
                            const chosen = availableCollegeQuotaOptions.find(
                              (opt) => `${opt.poolCode}|${opt.categoryCode}|${opt.seatType}` === nextKey,
                            );
                            setQuotaProposalForm({
                              ...quotaProposalForm,
                              poolKey: nextKey,
                              policyOrderReference:
                                chosen?.policyOrderReference ||
                                quotaProposalForm.policyOrderReference,
                            });
                          }}
                          disabled={!quotaProposalForm.courseOfferingPublicId}
                          required
                        >
                          <option value="">
                            {quotaProposalForm.courseOfferingPublicId
                              ? availableCollegeQuotaOptions.length > 0
                                ? 'Select active quota route...'
                                : 'No active quota routes configured by Super Admin'
                              : 'Select a course offering first'}
                          </option>
                          {availableCollegeQuotaOptions.map((p) => {
                            const key = `${p.poolCode}|${p.categoryCode}|${p.seatType}`;
                            return (
                              <option key={key} value={key} disabled={p.remainingSeats <= 0}>
                                {p.label}
                                {p.remainingSeats <= 0 ? ' (FULL)' : ''}
                              </option>
                            );
                          })}
                        </Select>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Input
                            label="5. Policy / Order Reference *"
                            placeholder="e.g. KU-SPORTS-QUOTA-2026 / MGMT-ORD-01"
                            value={quotaProposalForm.policyOrderReference}
                            onChange={(e) =>
                              setQuotaProposalForm({
                                ...quotaProposalForm,
                                policyOrderReference: e.target.value,
                              })
                            }
                            required
                          />
                          <Input
                            label="Evidence / Certificate Reference (Optional)"
                            placeholder="e.g. Sports Council Cert #1234"
                            value={quotaProposalForm.evidenceReference}
                            onChange={(e) =>
                              setQuotaProposalForm({
                                ...quotaProposalForm,
                                evidenceReference: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProposeQuotaOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={createQuotaProposalMutation.isPending}
                    disabled={
                      !quotaProposalForm.courseOfferingPublicId ||
                      !quotaProposalForm.poolKey ||
                      !quotaProposalForm.applicationPublicId ||
                      !quotaProposalForm.policyOrderReference.trim() ||
                      !quotaVerifyChecks.detailsVerified ||
                      !quotaVerifyChecks.originalsVerified
                    }
                  >
                    Confirm Verified Quota Admission
                  </Button>
                </div>
              </form>
            </Modal>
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
                                const defaultOfferingId =
                                  s.courseOffering?.publicId ||
                                  vacanciesQuery.data?.[0]?.courseOfferingPublicId ||
                                  '';
                                const defaultOffering = (vacanciesQuery.data || []).find(
                                  (v) => v.courseOfferingPublicId === defaultOfferingId,
                                );
                                const firstVacant =
                                  defaultOffering?.pools.find((p) => p.vacancy > 0) ||
                                  defaultOffering?.pools[0];
                                setActiveSpotSession(s);
                                setSpotCandidateSearch('');
                                setSpotVerifyChecks({
                                  detailsVerified: false,
                                  originalsVerified: false,
                                });
                                setSpotAllocForm({
                                  courseOfferingPublicId: defaultOfferingId,
                                  applicationPublicId: '',
                                  poolCode: firstVacant?.poolCode || '',
                                  categoryCode: firstVacant?.categoryCode || '',
                                  seatType: firstVacant?.seatType || 'REGULAR',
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
                        className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                          selectedConvId === c.publicId
                            ? 'border-l-2 border-l-primary bg-primary/5'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {c.subject}
                          </p>
                          {c.unread && <Badge variant="warning">Unread</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-foreground-muted">
                          <span className="font-medium text-slate-700">{c.sectionName}</span> ·{' '}
                          {c.category} · {c.status}
                        </p>
                        {c.lastSenderName && (
                          <p className="mt-1 text-[11px] text-slate-600">
                            <strong>
                              {c.lastSenderSide === 'SECTION' ? 'Section Staff' : 'College'}:
                            </strong>{' '}
                            {c.lastSenderName}
                            {c.lastSenderEmail ? ` (${c.lastSenderEmail})` : ''}
                          </p>
                        )}
                        {c.lastMessagePreview && (
                          <p className="mt-0.5 truncate text-[11px] text-foreground-muted">
                            {c.lastMessagePreview}
                          </p>
                        )}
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
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-muted">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-foreground">{m.senderName}</span>
                            {m.senderEmail && (
                              <span className="text-[11px] text-slate-500">({m.senderEmail})</span>
                            )}
                            <Badge variant={m.senderSide === 'SECTION' ? 'primary' : 'accent'}>
                              {m.senderSide === 'SECTION'
                                ? m.sectionName || convDetailsQuery.data.sectionName || 'University Section'
                                : 'College'}
                            </Badge>
                            {m.isInternalSectionNote && (
                              <Badge variant="warning">Internal Section Note</Badge>
                            )}
                          </div>
                          <span className="text-[11px]">{new Date(m.sentAt).toLocaleString()}</span>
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
          ) : rankListEntriesQuery.isError ? (
            <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {extractErrorMessage(rankListEntriesQuery.error, 'Unable to load rank list entries.')}
            </p>
          ) : (rankListEntriesQuery.data?.items || []).length === 0 ? (
            <p className="py-6 text-center text-sm text-foreground-muted">
              No candidates found in this rank list.
            </p>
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

      {/* MODAL: ALLOCATE SPOT SEAT (COLLEGE — SEARCH + DOCUMENT & DETAILS VERIFICATION) */}
      <Modal
        open={Boolean(activeSpotSession)}
        onClose={() => setActiveSpotSession(null)}
        title={`Spot Seat Allocation & Pre-Admission Verification — ${activeSpotSession?.sessionCode || ''}`}
        description="Step 1: Search & select an eligible candidate. Step 2: Verify student details, marks & original documents. Step 3: Allocate vacant seat atomically."
        maxWidthClass="max-w-4xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!spotVerifyChecks.detailsVerified || !spotVerifyChecks.originalsVerified) {
              toast.error('Please verify student details and original documents before confirming spot admission.');
              return;
            }
            allocateSpotMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* LEFT: COURSE + CANDIDATE SEARCH & LIST */}
            <div className="space-y-3 lg:col-span-5">
              <Select
                label="1. Course Offering"
                value={spotAllocForm.courseOfferingPublicId}
                onChange={(e) => {
                  const nextOfferingId = e.target.value;
                  const nextOffering = (vacanciesQuery.data || []).find(
                    (v) => v.courseOfferingPublicId === nextOfferingId,
                  );
                  const firstVacant =
                    nextOffering?.pools.find((p) => p.vacancy > 0) ||
                    nextOffering?.pools[0];
                  setSpotVerifyChecks({ detailsVerified: false, originalsVerified: false });
                  setSpotAllocForm({
                    ...spotAllocForm,
                    courseOfferingPublicId: nextOfferingId,
                    applicationPublicId: '',
                    poolCode: firstVacant?.poolCode || '',
                    categoryCode: firstVacant?.categoryCode || '',
                    seatType: firstVacant?.seatType || 'REGULAR',
                  });
                }}
                required
              >
                <option value="">Select offering...</option>
                {(vacanciesQuery.data || []).map((v) => (
                  <option key={v.courseOfferingPublicId} value={v.courseOfferingPublicId}>
                    {v.programmeName} (Vacancy: {v.totalVacancy})
                  </option>
                ))}
              </Select>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  2. Search Eligible Student (Name or Application No.)
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                  <input
                    type="search"
                    value={spotCandidateSearch}
                    onChange={(e) => setSpotCandidateSearch(e.target.value)}
                    placeholder="Type name or KU-2026-S..."
                    className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-md border border-border divide-y divide-border">
                {spotCandidatesQuery.isLoading ? (
                  <div className="p-3"><Skeleton className="h-24 w-full" /></div>
                ) : (spotCandidatesQuery.data || []).filter((c) => c.applicationPublicId).length === 0 ? (
                  <p className="p-3 text-xs text-foreground-muted">
                    No eligible unjoined candidates found for this search.
                  </p>
                ) : (
                  (spotCandidatesQuery.data || [])
                    .filter((c) => c.applicationPublicId)
                    .map((c) => {
                      const isSelected = spotAllocForm.applicationPublicId === c.applicationPublicId;
                      return (
                        <button
                          key={c.rankListEntryPublicId}
                          type="button"
                          onClick={() => {
                            setSpotVerifyChecks({ detailsVerified: false, originalsVerified: false });
                            setSpotAllocForm({
                              ...spotAllocForm,
                              applicationPublicId: c.applicationPublicId!,
                            });
                          }}
                          className={`w-full px-3 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-primary/10 border-l-2 border-l-primary'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-foreground truncate">
                              #{c.rankPosition} · {c.studentName}
                            </span>
                            <Badge variant="default" className="text-[10px]">
                              {c.categoryClaimCode || 'GEN'}
                            </Badge>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-foreground-muted">
                            {c.applicationNumber} · Index {c.finalScore}
                          </p>
                        </button>
                      );
                    })
                )}
              </div>
            </div>

            {/* RIGHT: STUDENT DOSSIER, DOCUMENT VERIFICATION & POOL SELECTION */}
            <div className="space-y-3 lg:col-span-7">
              {!spotAllocForm.applicationPublicId ? (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-md border border-dashed border-border bg-slate-50/50 p-6 text-center">
                  <ShieldCheck className="mb-2 h-8 w-8 text-foreground-muted" />
                  <p className="text-sm font-medium text-foreground">
                    Select a Student to Inspect Details &amp; Documents
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-foreground-muted">
                    Search and click a candidate on the left to review their profile, qualifying exam marks, category claims, and uploaded documents before allocating a spot seat.
                  </p>
                </div>
              ) : spotDossierQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : spotDossierQuery.data ? (
                <div className="space-y-3">
                  {/* Personal & Academic Summary */}
                  <div className="rounded-md border border-border bg-slate-50/60 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {spotDossierQuery.data.student.fullName}
                        </p>
                        <p className="font-mono text-xs text-foreground-muted">
                          {spotDossierQuery.data.student.applicationNumber} · DOB: {spotDossierQuery.data.student.dateOfBirth || '—'} · {spotDossierQuery.data.student.gender || '—'}
                        </p>
                      </div>
                      <Badge variant="primary">
                        {spotDossierQuery.data.student.applicationStatus}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <p><strong>Mobile:</strong> {spotDossierQuery.data.student.mobile || '—'}</p>
                      <p><strong>Email:</strong> {spotDossierQuery.data.student.email || '—'}</p>
                      <p><strong>Guardian:</strong> {spotDossierQuery.data.student.guardianName || '—'}</p>
                      <p><strong>Guardian Ph:</strong> {spotDossierQuery.data.student.guardianMobile || '—'}</p>
                    </div>
                  </div>

                  {/* Qualifying Academic Details */}
                  {spotDossierQuery.data.academic && (
                    <div className="rounded-md border border-border p-3 space-y-2 text-xs">
                      <p className="font-semibold text-foreground">
                        Qualifying Exam: {spotDossierQuery.data.academic.boardName} ({spotDossierQuery.data.academic.streamName})
                      </p>
                      <p className="text-foreground-muted">
                        Reg No: {spotDossierQuery.data.academic.registerNumber} · Year: {spotDossierQuery.data.academic.passingYear} · Attempts: {spotDossierQuery.data.academic.attemptCount} · Total:{' '}
                        <strong>
                          {spotDossierQuery.data.academic.totalObtainedMarks ?? '—'} /{' '}
                          {spotDossierQuery.data.academic.totalMaximumMarks ?? '—'}
                        </strong>
                      </p>
                      {spotDossierQuery.data.academic.subjects.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {spotDossierQuery.data.academic.subjects.map((sub, i) => (
                            <span
                              key={i}
                              className="rounded border border-border bg-slate-50 px-2 py-0.5 text-[11px]"
                            >
                              {sub.subjectName}: <strong>{sub.obtainedMarks}</strong>/{sub.maximumMarks}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Claims & Uploaded Documents */}
                  <div className="rounded-md border border-border p-3 space-y-2 text-xs">
                    <p className="font-semibold text-foreground">
                      Claims &amp; Uploaded Documents ({spotDossierQuery.data.documents.length})
                    </p>
                    {spotDossierQuery.data.claims.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {spotDossierQuery.data.claims.map((cl) => (
                          <Badge key={cl.publicId} variant="accent">
                            {cl.claimType}: {cl.claimCode}
                            {cl.certificateNumber ? ` (${cl.certificateNumber})` : ''}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {spotDossierQuery.data.documents.length === 0 ? (
                      <p className="text-foreground-muted">No uploaded documents on file — inspect physical originals carefully.</p>
                    ) : (
                      <ul className="divide-y divide-border rounded border border-border bg-white">
                        {spotDossierQuery.data.documents.map((doc) => (
                          <li
                            key={doc.publicId}
                            className="flex items-center justify-between px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-foreground truncate">
                                {doc.documentCode} — {doc.originalFileName}
                              </p>
                              <p className="text-[10px] text-foreground-muted">
                                {(doc.fileSizeBytes / 1024).toFixed(1)} KB · Uploaded{' '}
                                {new Date(doc.uploadedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant="default">On File</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Mandatory Pre-Admission Verification Checkboxes */}
                  <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-amber-900">
                      3. Mandatory Pre-Admission Verification
                    </p>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={spotVerifyChecks.detailsVerified}
                        onChange={(e) =>
                          setSpotVerifyChecks((prev) => ({
                            ...prev,
                            detailsVerified: e.target.checked,
                          }))
                        }
                      />
                      <span>
                        Verified student identity, qualifying marks, and reservation/category claims against original certificates.
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={spotVerifyChecks.originalsVerified}
                        onChange={(e) =>
                          setSpotVerifyChecks((prev) => ({
                            ...prev,
                            originalsVerified: e.target.checked,
                          }))
                        }
                      />
                      <span>
                        Physically inspected mandatory original documents (Marklist, TC/CC, Community/Income certificate where applicable).
                      </span>
                    </label>
                  </div>

                  {/* Pool Selection & Remarks */}
                  {(() => {
                    const selectedOffering = (vacanciesQuery.data || []).find(
                      (v) => v.courseOfferingPublicId === spotAllocForm.courseOfferingPublicId,
                    );
                    const matrixPools = selectedOffering?.pools || [];
                    const selectedKey = `${spotAllocForm.poolCode}|${spotAllocForm.categoryCode}|${spotAllocForm.seatType}`;
                    return (
                      <Select
                        label="4. Approved Seat Pool & Category (Live Vacancy)"
                        value={selectedKey}
                        onChange={(e) => {
                          const [poolCode, categoryCode, seatType] = e.target.value.split('|');
                          setSpotAllocForm({
                            ...spotAllocForm,
                            poolCode: poolCode || '',
                            categoryCode: categoryCode || '',
                            seatType: seatType || 'REGULAR',
                          });
                        }}
                        required
                      >
                        <option value="||REGULAR">Select vacant pool from approved seat matrix...</option>
                        {matrixPools.map((p, idx) => (
                          <option
                            key={`${p.poolCode}-${p.categoryCode}-${p.seatType}-${idx}`}
                            value={`${p.poolCode}|${p.categoryCode}|${p.seatType}`}
                            disabled={p.vacancy <= 0}
                          >
                            {p.poolName} — {p.poolCode} / {p.categoryCode} [{p.seatType}] (Vacancy: {p.vacancy})
                          </option>
                        ))}
                      </Select>
                    );
                  })()}

                  <Input
                    label="Verification / Allocation Remarks (Optional)"
                    placeholder="e.g., Originals verified in person; spot seat allotted."
                    value={spotAllocForm.remarks}
                    onChange={(e) => setSpotAllocForm({ ...spotAllocForm, remarks: e.target.value })}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveSpotSession(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={allocateSpotMutation.isPending}
              disabled={
                !spotAllocForm.applicationPublicId ||
                !spotVerifyChecks.detailsVerified ||
                !spotVerifyChecks.originalsVerified
              }
            >
              Confirm Verified Spot Allocation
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
