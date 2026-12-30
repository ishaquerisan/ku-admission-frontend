import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse, PaginatedResponse, PaginationMeta } from '@/types/api';

export interface SectionDashboardResponse {
  admissionCyclePublicId: string;
  cycleName: string;
  statistics: {
    totalApplications: number;
    draftApplications: number;
    submittedOrCompletedApplications: number;
    allottedStudents: number;
    reportedAtCollege: number;
    documentsVerified: number;
    temporaryJoined: number;
    permanentJoined: number;
    paymentsSuccessfulCount: number;
    paymentsPendingCount: number;
    paymentsFailedCount: number;
    verifiedPaymentsTotalInr: string;
    pendingRefunds: number;
    refundedCount: number;
    openCorrections: number;
    pendingMemos: number;
    activeSpotSessions: number;
    unreadCollegeMessages: number;
    activeSpecialRoutes: number;
    pendingSpecialClaims: number;
  };
  note: string;
  generatedAt: string;
}

export interface SectionStudentItem {
  applicationPublicId: string;
  applicationNumber: string;
  status: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  nationality: string | null;
  guardianName: string | null;
  guardianMobile: string | null;
  createdAt: string;
}

export interface CorrectionRequestItem {
  publicId: string;
  requestNumber: string;
  applicationPublicId: string | null;
  applicationNumber: string;
  studentName: string;
  fieldName: string;
  existingValue: string | null;
  requestedValue: string;
  explanation: string;
  affectsEligibilityOrIndex: boolean;
  status: string;
  decisionRemarks: string | null;
  appliedAt: string | null;
  createdAt: string;
}

export interface RefundRequestItem {
  publicId: string;
  refundReference: string;
  applicationNumber: string;
  studentName: string;
  paymentSourceType?: string;
  paymentLabel?: string;
  merchantOrderNo: string;
  receiptNumber?: string | null;
  sbiTransactionRef: string | null;
  paidAmountInr: string;
  requestedAmountInr: string;
  approvedAmountInr: string | null;
  processingMode: string;
  financeOrGatewayReference: string | null;
  status: string;
  reason: string;
  policyReference: string | null;
  remarks: string | null;
  bankDetails?: {
    accountHolder: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    branch: string | null;
  } | null;
  createdAt: string;
  reviewedAt?: string | null;
  reconciledAt: string | null;
}

export interface TrialRegistrationItem {
  publicId: string;
  trialCode: string;
  candidateName: string;
  courseName: string;
  samplePayload: Record<string, unknown>;
  simulationResult: Record<string, unknown> | null;
  status: string;
  isTrialSandbox: boolean;
  createdAt: string;
}

export interface SectionMemoItem {
  publicId: string;
  memoNumber: string;
  memoType: 'RE_ADMIT' | 'RECONSIDER';
  applicationNumber: string;
  studentName: string;
  collegeName: string | null;
  courseName: string | null;
  policyOrderReference: string;
  reason: string;
  conditionsText: string | null;
  validUntil: string;
  status: string;
  decisionRemarks: string | null;
  issuedAt: string | null;
  createdAt: string;
}

export interface SpecialRouteItem {
  publicId: string;
  routeCode: string;
  routeName: string;
  routeCategory: string;
  policyOrderReference: string;
  seatPoolCode: string | null;
  isAdditionalOverIntake: boolean;
  participatesInCentralAllotment: boolean;
  responsibleSection: string;
  status: string;
  applicationCount: number;
  createdAt: string;
}

export const sectionAdminApi = {
  async getDashboard(): Promise<SectionDashboardResponse> {
    const res = await apiClient.get<ApiSuccessResponse<SectionDashboardResponse>>(
      '/section/dashboard',
    );
    return res.data.data;
  },

  async searchStudents(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<SectionStudentItem>> {
    const res = await apiClient.get<ApiSuccessResponse<SectionStudentItem[]>>(
      '/section/students',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },

  async verifyProfile(
    applicationPublicId: string,
    payload: {
      fieldOrSection: string;
      outcome: string;
      remarks: string;
      evidenceReference?: string;
    },
  ) {
    const res = await apiClient.post(
      `/section/students/${applicationPublicId}/verify`,
      payload,
    );
    return res.data.data;
  },

  async controlledEditProfile(
    applicationPublicId: string,
    payload: {
      fieldName: string;
      newValue: string;
      reason: string;
      affectsEligibilityOrIndex?: boolean;
    },
  ) {
    const res = await apiClient.patch(
      `/section/students/${applicationPublicId}/profile`,
      payload,
    );
    return res.data.data;
  },

  async listCorrections(status?: string): Promise<CorrectionRequestItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<CorrectionRequestItem[]>>(
      '/section/correction-requests',
      { params: { status } },
    );
    return res.data.data;
  },

  async createCorrection(payload: {
    applicationPublicId: string;
    fieldName: string;
    requestedValue: string;
    explanation: string;
    affectsEligibilityOrIndex?: boolean;
  }) {
    const res = await apiClient.post('/section/correction-requests', payload);
    return res.data.data;
  },

  async decideCorrection(
    requestPublicId: string,
    payload: { decision: 'APPROVED' | 'REJECTED' | 'MORE_INFO_REQUIRED'; remarks: string },
  ) {
    const res = await apiClient.post(
      `/section/correction-requests/${requestPublicId}/decision`,
      payload,
    );
    return res.data.data;
  },

  async listRefunds(status?: string): Promise<RefundRequestItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<RefundRequestItem[]>>(
      '/section/refunds',
      { params: { status } },
    );
    return res.data.data;
  },

  async reviewRefund(
    refundPublicId: string,
    payload: {
      status: string;
      approvedAmountInr?: string;
      financeOrGatewayReference?: string;
      remarks: string;
    },
  ) {
    const res = await apiClient.post(`/section/refunds/${refundPublicId}/review`, payload);
    return res.data.data;
  },

  async listTrials(): Promise<TrialRegistrationItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<TrialRegistrationItem[]>>(
      '/section/trial-registrations',
    );
    return res.data.data;
  },

  async createTrial(payload: {
    candidateName: string;
    samplePayload: Record<string, unknown>;
  }) {
    const res = await apiClient.post('/section/trial-registrations', payload);
    return res.data.data;
  },

  async archiveTrial(trialPublicId: string) {
    const res = await apiClient.delete(`/section/trial-registrations/${trialPublicId}`);
    return res.data.data;
  },

  async listMemos(memoType?: 'RE_ADMIT' | 'RECONSIDER'): Promise<SectionMemoItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SectionMemoItem[]>>('/section/memos', {
      params: memoType ? { memoType } : undefined,
    });
    return res.data.data;
  },

  async listStudentReconsiderRequests(): Promise<
    Array<{
      publicId: string;
      memoNumber: string;
      applicationNumber: string;
      missedReasonCategory: string;
      reason: string;
      status: string;
      decisionRemarks: string | null;
      validUntil: string;
      issuedAt: string | null;
      createdAt: string;
    }>
  > {
    const res = await apiClient.get('/section/student/reconsider-requests');
    return res.data.data;
  },

  async submitStudentReconsiderRequest(payload: {
    missedReasonCategory?: string;
    reason: string;
  }) {
    const res = await apiClient.post('/section/student/reconsider-requests', payload);
    return res.data.data;
  },

  async createMemo(payload: {
    memoType: 'RE_ADMIT' | 'RECONSIDER';
    applicationPublicId: string;
    policyOrderReference: string;
    reason: string;
    conditionsText?: string;
    validUntil: string;
  }) {
    const res = await apiClient.post('/section/memos', payload);
    return res.data.data;
  },

  async decideMemo(
    memoPublicId: string,
    payload: { action: 'APPROVE_AND_ISSUE' | 'REJECT' | 'REVOKE'; remarks: string },
  ) {
    const res = await apiClient.post(`/section/memos/${memoPublicId}/decision`, payload);
    return res.data.data;
  },

  async listSpecialRoutes(): Promise<SpecialRouteItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<SpecialRouteItem[]>>(
      '/section/special-admission-routes',
    );
    return res.data.data;
  },

  async createSpecialRoute(payload: {
    routeCode: string;
    routeName: string;
    routeCategory: string;
    policyOrderReference: string;
    seatPoolCode?: string;
    isAdditionalOverIntake?: boolean;
    participatesInCentralAllotment?: boolean;
    responsibleSection: string;
  }) {
    const res = await apiClient.post('/section/special-admission-routes', payload);
    return res.data.data;
  },
};
