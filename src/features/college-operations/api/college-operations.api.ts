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
  college: { publicId: string; name: string } | null;
  sectionName: string;
  category: string;
  priority: string;
  subject: string;
  status: string;
  lastMessageAt: string;
  unread: boolean;
  createdAt: string;
}

export interface ConversationDetailsItem {
  publicId: string;
  conversationCode: string;
  college: { publicId: string; name: string } | null;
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
    body: string;
    isInternalSectionNote: boolean;
    sentAt: string;
  }>;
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
    rankList: {
      publicId: string;
      rankListCode: string;
      rankListName: string;
      rankListType: string;
      listVersion: number;
      programmeName: string;
      publishedAt: string | null;
    };
    items: CollegeRankListEntryItem[];
    meta: PaginationMeta;
  }> {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        rankList: {
          publicId: string;
          rankListCode: string;
          rankListName: string;
          rankListType: string;
          listVersion: number;
          programmeName: string;
          publishedAt: string | null;
        };
        items: CollegeRankListEntryItem[];
        meta: PaginationMeta;
      }>
    >(`/college/rank-lists/${rankListPublicId}/entries`, { params });
    return res.data.data;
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

  async updateSpotSessionStatus(
    sessionPublicId: string,
    payload: { status: string; remarks?: string },
  ) {
    const res = await apiClient.patch(
      `/college/spot-admissions/sessions/${sessionPublicId}/status`,
      payload,
    );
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

  async listConversations(params?: {
    collegePublicId?: string;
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
