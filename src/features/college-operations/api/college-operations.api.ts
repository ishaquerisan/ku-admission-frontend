import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse, PaginatedResponse, PaginationMeta } from '@/types/api';

export interface CollegeDashboardResponse {
  college: {
    publicId: string;
    collegeCode: string;
    name: string;
    district: string;
  } | null;
  metrics: {
    allottedCount: number;
    acceptedCount: number;
    reportedCount: number;
    paymentPendingCount: number;
    paymentConfirmedCount: number;
    documentsPendingCount: number;
    documentsVerifiedCount: number;
    defectsOpen: number;
    defectsResponded: number;
    defectsOverdue: number;
    defectsResolved: number;
    temporaryJoinedCount: number;
    permanentJoinedCount: number;
    notJoinedOrCancelledCount: number;
    totalSanctionedIntake: number;
    totalAdditionalSeats: number;
    totalVacancy: number;
    totalSpotAllocated: number;
    activeSpotSessions: number;
    tcIssuedCount: number;
    pendingTransfers: number;
    unreadMessages: number;
  };
  generatedAt: string;
}

export interface CollegeAdmissionStudentItem {
  allotmentPublicId: string;
  confirmationPublicId: string | null;
  applicationPublicId: string | null;
  applicationNumber: string;
  studentName: string;
  courseOfferingPublicId: string | null;
  programmeCode: string;
  programmeName: string;
  collegeName: string;
  roundNumber: number | null;
  roundName: string;
  poolCode: string;
  categoryCode: string;
  seatType: string;
  allottedPriority: number;
  rankUsed: number;
  allotmentStatus: string;
  responseStatus: string;
  paymentStatus: string;
  reportingStatus: string;
  documentVerificationStatus: string;
  joiningStatus: string;
  openDefectCount: number;
  overallStatus: string;
  allottedAt: string;
}

export interface CollegeRankListItem {
  publicId: string;
  rankListCode: string;
  rankListName: string;
  rankListType: string;
  rankingScope: string;
  listVersion: number;
  totalCandidates: number;
  status: string;
  publishedAt: string | null;
  course: { publicId: string; programmeCode: string; programmeName: string } | null;
}

export interface CollegeRankListEntryItem {
  publicId: string;
  rankPosition: number;
  displayRank: number;
  applicationPublicId: string | null;
  applicationNumber: string;
  studentName: string;
  finalScore: string;
  categoryClaimCode: string | null;
  isTied: boolean;
  tieBreakSummary: string | null;
  entryStatus: string;
}

export interface PoolVacancyItem {
  poolCode: string;
  poolName: string;
  categoryCode: string;
  seatType: string;
  approvedSeats: number;
  centralAllottedOccupied: number;
  spotAllocatedOccupied: number;
  temporaryJoinedCount: number;
  permanentJoinedCount: number;
  releasedOrCancelledCount: number;
  totalOccupied: number;
  vacancy: number;
}

export interface OfferingVacancyItem {
  seatMatrixPublicId: string;
  matrixVersion: number;
  matrixStatus: string;
  courseOfferingPublicId: string;
  programmeCode: string;
  programmeName: string;
  sanctionedIntake: number;
  regularSeatTotal: number;
  additionalSeatTotal: number;
  grandTotal: number;
  totalOccupied: number;
  totalVacancy: number;
  temporaryJoinedTotal: number;
  permanentJoinedTotal: number;
  spotAllocatedTotal: number;
  snapshotTimestamp: string;
  pools: PoolVacancyItem[];
}

export interface StudentTransferItem {
  publicId: string;
  transferReference: string;
  transferType: string;
  applicationNumber: string;
  studentName: string;
  fromCollege: { publicId: string; name: string } | null;
  toCollege: { publicId: string; name: string } | null;
  directionForCollege: string;
  reason: string;
  approvalReference: string;
  effectiveDate: string;
  status: string;
  acknowledgedOutAt: string | null;
  acknowledgedInAt: string | null;
  remarks: string | null;
}

export interface TransferCertificateItem {
  publicId: string;
  tcNumber: string;
  applicationNumber: string;
  studentName: string;
  collegeName: string;
  issueDate: string;
  reason: string;
  templateVersion: string;
  versionNumber: number;
  isActive: boolean;
  status: string;
  remarks: string | null;
  createdAt: string;
}

export interface SpotSessionItem {
  publicId: string;
  sessionCode: string;
  title: string;
  approvalOrderReference: string;
  college: { publicId: string; name: string } | null;
  courseOffering: { publicId: string; programmeName: string } | null;
  allowedPoolCodes: string[];
  startsAt: string;
  endsAt: string;
  allowOnlyPublishedRankCandidates: boolean;
  status: string;
  canAllocateNow: boolean;
  allocationCount: number;
  remarks: string | null;
}

export interface SpotAllocationItem {
  publicId: string;
  allocationReference: string;
  sessionCode: string;
  sessionTitle: string;
  applicationNumber: string;
  studentName: string;
  programmeName: string;
  poolCode: string;
  categoryCode: string;
  seatType: string;
  vacancyBefore: number;
  vacancyAfter: number;
  status: string;
  allocatedAt: string;
  remarks: string | null;
}

export interface ConversationSummaryItem {
  publicId: string;
  conversationCode: string;
  targetType?: 'COLLEGE' | 'SECTION_STAFF';
  college: { publicId: string; collegeCode?: string; name: string } | null;
  recipientStaff?: { publicId: string; fullName: string; email: string | null } | null;
  receiverLabel?: string;
  sectionName: string;
  category: string;
  priority: string;
  subject: string;
  status: string;
  lastMessageAt: string;
  unread: boolean;
  createdAt: string;
  startedByName?: string | null;
  startedByEmail?: string | null;
  startedBySide?: 'COLLEGE' | 'SECTION' | null;
  lastSenderName?: string | null;
  lastSenderEmail?: string | null;
  lastSenderSide?: 'COLLEGE' | 'SECTION' | null;
  lastMessagePreview?: string | null;
  messageCount?: number;
}

export interface ConversationDetailsItem {
  publicId: string;
  conversationCode: string;
  targetType?: 'COLLEGE' | 'SECTION_STAFF';
  college: { publicId: string; collegeCode?: string; name: string } | null;
  recipientStaff?: { publicId: string; fullName: string; email: string | null } | null;
  receiverLabel?: string;
  startedByName?: string | null;
  startedByEmail?: string | null;
  startedBySide?: 'COLLEGE' | 'SECTION' | null;
  sectionName: string;
  category: string;
  priority: string;
  subject: string;
  status: string;
  lastMessageAt: string;
  messages: Array<{
    publicId: string;
    senderSide: 'COLLEGE' | 'SECTION';
    senderName: string;
    senderEmail?: string | null;
    sectionName?: string | null;
    body: string;
    isInternalSectionNote: boolean;
    sentAt: string;
  }>;
}

export interface SectionStaffRecipientItem {
  publicId: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
}

export interface CollegeRecipientItem {
  publicId: string;
  collegeCode: string;
  name: string;
  district: string | null;
}

export interface QuotaAdmissionRowItem {
  courseOfferingPublicId: string;
  programmeCode: string;
  programmeName: string;
  matrixVersion: number;
  matrixStatus: string;
  poolCode: string;
  poolName: string;
  categoryCode: string;
  seatType: 'REGULAR' | 'ADDITIONAL';
  approvedQuotaSeats: number;
  centralAllotmentFilled: number;
  spotAdmissionFilled: number;
  temporaryJoined: number;
  permanentJoined: number;
  releasedOrCancelled: number;
  totalFilled: number;
  vacancy: number;
  snapshotTimestamp: string;
}

export const collegeOperationsApi = {
  async getDashboard(collegePublicId?: string): Promise<CollegeDashboardResponse> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeDashboardResponse>>(
      '/college/dashboard',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async listAdmissions(params: {
    collegePublicId?: string;
    filter?: string;
    search?: string;
    courseOfferingPublicId?: string;
    poolCode?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<CollegeAdmissionStudentItem>> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeAdmissionStudentItem[]>>(
      '/college/admissions',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },

  async listRankLists(collegePublicId?: string): Promise<CollegeRankListItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeRankListItem[]>>(
      '/college/rank-lists',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async getRankListEntries(
    rankListPublicId: string,
    params: { search?: string; page?: number; limit?: number },
  ): Promise<{
    items: CollegeRankListEntryItem[];
    meta: PaginationMeta;
  }> {
    const res = await apiClient.get<
      ApiSuccessResponse<
        | CollegeRankListEntryItem[]
        | { items: CollegeRankListEntryItem[]; meta?: PaginationMeta }
      >
    >(`/college/rank-lists/${rankListPublicId}/entries`, { params });
    const raw = res.data.data;
    const items = Array.isArray(raw) ? raw : raw?.items ?? [];
    const meta =
      (res.data.meta as PaginationMeta | undefined) ??
      (!Array.isArray(raw) ? raw?.meta : undefined) ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        totalItems: items.length,
        totalPages: 1,
      };
    return { items, meta };
  },

  async getVacancies(collegePublicId?: string): Promise<OfferingVacancyItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<OfferingVacancyItem[]>>(
      '/college/vacancies',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async getQuotaAdmissions(collegePublicId?: string): Promise<QuotaAdmissionRowItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<QuotaAdmissionRowItem[]>>(
      '/college/quota-admissions',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async listTransfers(params: {
    collegePublicId?: string;
    direction?: 'ALL' | 'IN' | 'OUT';
  }): Promise<StudentTransferItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<StudentTransferItem[]>>(
      '/college/transfers',
      { params },
    );
    return res.data.data;
  },

  async acknowledgeTransfer(
    transferPublicId: string,
    payload: { direction: 'OUT' | 'IN'; remarks?: string },
  ) {
    const res = await apiClient.post(
      `/college/transfers/${transferPublicId}/acknowledge`,
      payload,
    );
    return res.data.data;
  },

  async listTransferCertificates(
    collegePublicId?: string,
  ): Promise<TransferCertificateItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<TransferCertificateItem[]>>(
      '/college/transfer-certificates',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async issueTransferCertificate(payload: {
    confirmationPublicId: string;
    reason: string;
    issueDate?: string;
    isReissue?: boolean;
    remarks?: string;
  }) {
    const res = await apiClient.post('/college/transfer-certificates', payload);
    return res.data.data;
  },

  async listSpotSessions(collegePublicId?: string): Promise<SpotSessionItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SpotSessionItem[]>>(
      '/college/spot-admissions/sessions',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async createSpotSession(payload: {
    collegePublicId: string;
    courseOfferingPublicId?: string;
    title: string;
    approvalOrderReference: string;
    allowedPoolCodes?: string[];
    startsAt: string;
    endsAt: string;
    allowOnlyPublishedRankCandidates?: boolean;
    remarks?: string;
  }) {
    const res = await apiClient.post('/college/spot-admissions/sessions', payload);
    return res.data.data;
  },

  async getSpotCandidates(
    sessionPublicId: string,
    params: { courseOfferingPublicId?: string; search?: string },
  ): Promise<
    Array<{
      rankListEntryPublicId: string;
      applicationPublicId: string | null;
      applicationNumber: string;
      studentName: string;
      rankPosition: number;
      finalScore: string;
      categoryClaimCode: string | null;
    }>
  > {
    const res = await apiClient.get<
      ApiSuccessResponse<
        Array<{
          rankListEntryPublicId: string;
          applicationPublicId: string | null;
          applicationNumber: string;
          studentName: string;
          rankPosition: number;
          finalScore: string;
          categoryClaimCode: string | null;
        }>
      >
    >(`/college/spot-admissions/sessions/${sessionPublicId}/candidates`, { params });
    return res.data.data;
  },

  async getSpotCandidateDossier(
    sessionPublicId: string,
    applicationPublicId: string,
  ): Promise<{
    student: {
      applicationPublicId: string;
      applicationNumber: string;
      applicationStatus: string;
      fullName: string;
      dateOfBirth: string | null;
      gender: string | null;
      nationality: string | null;
      guardianName: string | null;
      guardianMobile: string | null;
      email: string | null;
      mobile: string | null;
    };
    academic: {
      boardName: string;
      streamName: string;
      qualifyingExamName: string;
      registerNumber: string;
      passingYear: number;
      resultStatus: string;
      attemptCount: number;
      totalObtainedMarks: string | null;
      totalMaximumMarks: string | null;
      subjects: Array<{
        subjectName: string;
        obtainedMarks: string | null;
        maximumMarks: string | null;
      }>;
    } | null;
    claims: Array<{
      publicId: string;
      claimType: string;
      claimCode: string;
      certificateNumber: string | null;
      issuingAuthority: string | null;
      status: string;
    }>;
    documents: Array<{
      publicId: string;
      documentCode: string;
      originalFileName: string;
      mimeType: string;
      fileSizeBytes: number;
      uploadedAt: string;
    }>;
  }> {
    const res = await apiClient.get(
      `/college/spot-admissions/sessions/${sessionPublicId}/candidates/${applicationPublicId}/dossier`,
    );
    return res.data.data;
  },

  async allocateSpotSeat(
    sessionPublicId: string,
    payload: {
      courseOfferingPublicId: string;
      applicationPublicId: string;
      poolCode: string;
      categoryCode?: string;
      seatType?: string;
      remarks?: string;
    },
  ) {
    const res = await apiClient.post(
      `/college/spot-admissions/sessions/${sessionPublicId}/allocations`,
      payload,
    );
    return res.data.data;
  },

  async listSpotAllocations(collegePublicId?: string): Promise<SpotAllocationItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SpotAllocationItem[]>>(
      '/college/spot-admissions/records',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async listCollegeRecipients(): Promise<CollegeRecipientItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeRecipientItem[]>>(
      '/college/messages/recipients/colleges',
    );
    return res.data.data;
  },

  async listSectionStaffRecipients(): Promise<SectionStaffRecipientItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SectionStaffRecipientItem[]>>(
      '/college/messages/recipients/section-staff',
    );
    return res.data.data;
  },

  async listConversations(params?: {
    collegePublicId?: string;
    targetType?: 'ALL' | 'COLLEGE' | 'SECTION_STAFF';
    category?: string;
    status?: string;
  }): Promise<ConversationSummaryItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<ConversationSummaryItem[]>>(
      '/college/messages',
      { params },
    );
    return res.data.data;
  },

  async createConversation(payload: {
    collegePublicId?: string;
    recipientUserPublicId?: string;
    sectionName: string;
    category: string;
    priority?: string;
    subject: string;
    body: string;
  }): Promise<ConversationDetailsItem> {
    const res = await apiClient.post<ApiSuccessResponse<ConversationDetailsItem>>(
      '/college/messages',
      payload,
    );
    return res.data.data;
  },

  async getConversation(conversationPublicId: string): Promise<ConversationDetailsItem> {
    const res = await apiClient.get<ApiSuccessResponse<ConversationDetailsItem>>(
      `/college/messages/${conversationPublicId}`,
    );
    return res.data.data;
  },

  async replyToConversation(
    conversationPublicId: string,
    payload: { body: string; isInternalSectionNote?: boolean; status?: string },
  ): Promise<ConversationDetailsItem> {
    const res = await apiClient.post<ApiSuccessResponse<ConversationDetailsItem>>(
      `/college/messages/${conversationPublicId}/replies`,
      payload,
    );
    return res.data.data;
  },

  async getReport(
    reportType: string,
    collegePublicId?: string,
  ): Promise<{
    reportType: string;
    generatedAt: string;
    rowCount: number;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        reportType: string;
        generatedAt: string;
        rowCount: number;
        rows: Record<string, unknown>[];
      }>
    >(`/college/reports/${reportType}`, { params: { collegePublicId } });
    return res.data.data;
  },
};
