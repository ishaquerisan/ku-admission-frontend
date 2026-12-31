import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface CloseoutPreviewResponse {
  preview: {
    cyclePublicId: string;
    cycleName: string;
    configuredFinalRound: {
      publicId: string;
      roundNumber: number;
      roundName: string;
      status: string;
    } | null;
    activeAllotments: number;
    acceptedAllotments: number;
    declinedOrExpired: number;
    reportedAtCollege: number;
    paymentConfirmed: number;
    paymentPending: number;
    documentsVerified: number;
    temporaryJoined: number;
    permanentJoined: number;
    cancelledOrNotJoined: number;
    openBlockingDefects: number;
    previewGeneratedAt: string;
  };
  previousCloseouts: Array<{
    publicId: string;
    closeoutReference: string;
    versionNumber: number;
    status: string;
    closedAt: string;
    reason: string;
  }>;
}

export interface QuotaProposalItem {
  publicId: string;
  proposalReference: string;
  collegeName: string;
  programmeName: string;
  applicationPublicId?: string | null;
  applicationNumber: string;
  studentName: string;
  poolCode: string;
  categoryCode: string;
  seatType: string;
  policyOrderReference: string;
  studentConsentRecorded: boolean;
  status: string;
  decisionRemarks: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
}

export interface FinalCollegeSubmissionItem {
  publicId: string;
  submissionReference: string;
  collegeName: string;
  collegeCode: string;
  versionNumber: number;
  discrepancyCount: number;
  status: string;
  reconciliationSnapshot: Record<string, number>;
  submittedAt: string;
  reviewedAt: string | null;
  reviewRemarks: string | null;
}

export interface FinalDatasetItem {
  publicId: string;
  datasetCode: string;
  versionNumber: number;
  includedCount: number;
  heldCount: number;
  excludedCount: number;
  status: string;
  approvalReference: string | null;
  generatedAt: string;
  approvedAt: string | null;
  lockedAt: string | null;
}

export interface QuotaCandidateOption {
  applicationPublicId: string;
  applicationNumber: string;
  studentName: string;
  rankPosition: number;
  finalScore: string;
  categoryClaimCode: string | null;
}

export interface QuotaCandidateDossier {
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
      maximumMarks: string;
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
}

export interface FinalAdmittedStudentRow {
  recordKey: string;
  applicationNumber: string;
  studentName: string;
  programmeCode: string;
  programmeName: string;
  admissionSource: 'ALLOTMENT' | 'SPOT' | 'QUOTA';
  quotaOrPool: string;
  joiningStatus: string;
  admittedAt: string | null;
}

export interface ActiveSpecialRouteItem {
  publicId: string;
  routeCode: string;
  routeName: string;
  routeCategory: string;
  policyOrderReference: string;
  seatPoolCode: string;
  isAdditionalOverIntake: boolean;
  responsibleSection: string;
  status: string;
}

export const postAllotmentApi = {
  async previewCloseout(): Promise<CloseoutPreviewResponse> {
    const res = await apiClient.get<ApiSuccessResponse<CloseoutPreviewResponse>>(
      '/post-allotment/closeout/preview',
    );
    return res.data.data;
  },

  async confirmCloseout(payload: { finalRoundPublicId?: string; reason: string }) {
    const res = await apiClient.post('/post-allotment/closeout/confirm', payload);
    return res.data.data;
  },

  async listActiveSpecialRoutes(): Promise<ActiveSpecialRouteItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<ActiveSpecialRouteItem[]>>(
      '/post-allotment/active-special-routes',
    );
    return res.data.data;
  },

  async searchQuotaCandidates(params: {
    courseOfferingPublicId?: string;
    search?: string;
  }): Promise<QuotaCandidateOption[]> {
    const res = await apiClient.get<ApiSuccessResponse<QuotaCandidateOption[]>>(
      '/post-allotment/quota-candidates',
      {
        params: {
          courseOfferingPublicId: params.courseOfferingPublicId || undefined,
          search: params.search || undefined,
        },
      },
    );
    return res.data.data;
  },

  async getQuotaCandidateDossier(applicationPublicId: string): Promise<QuotaCandidateDossier> {
    const res = await apiClient.get<ApiSuccessResponse<QuotaCandidateDossier>>(
      `/post-allotment/quota-candidates/${applicationPublicId}/dossier`,
    );
    return res.data.data;
  },

  async createQuotaProposal(payload: {
    courseOfferingPublicId: string;
    applicationPublicId: string;
    poolCode: string;
    categoryCode?: string;
    seatType?: string;
    policyOrderReference: string;
    studentConsentRecorded: boolean;
    evidenceReference?: string;
  }) {
    const res = await apiClient.post('/post-allotment/quota-proposals', payload);
    return res.data.data;
  },

  async listQuotaProposals(collegePublicId?: string): Promise<QuotaProposalItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<QuotaProposalItem[]>>(
      '/post-allotment/quota-proposals',
      { params: { collegePublicId } },
    );
    return res.data.data;
  },

  async decideQuotaProposal(
    proposalPublicId: string,
    payload: { action: 'APPROVE' | 'REJECT'; remarks: string },
  ) {
    const res = await apiClient.post(
      `/post-allotment/quota-proposals/${proposalPublicId}/decision`,
      payload,
    );
    return res.data.data;
  },

  async getCollegeRegisterPreview() {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        college: { publicId: string; collegeCode: string; name: string } | null;
        snapshot: Record<string, number>;
        discrepancyCount: number;
        admittedStudents: FinalAdmittedStudentRow[];
        generatedAt: string;
      }>
    >('/post-allotment/college-register/preview');
    return res.data.data;
  },

  async submitCollegeRegister(payload: { remarks?: string }) {
    const res = await apiClient.post('/post-allotment/college-register/submit', payload);
    return res.data.data;
  },

  async listCollegeRegisters(): Promise<FinalCollegeSubmissionItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<FinalCollegeSubmissionItem[]>>(
      '/post-allotment/college-registers',
    );
    return res.data.data;
  },

  async reviewCollegeRegister(
    submissionPublicId: string,
    payload: {
      decision: 'SECTION_APPROVED' | 'RETURNED_WITH_DISCREPANCIES';
      remarks: string;
    },
  ) {
    const res = await apiClient.post(
      `/post-allotment/college-registers/${submissionPublicId}/decision`,
      payload,
    );
    return res.data.data;
  },

  async previewFinalDataset() {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        cycleName: string;
        counts: { includedExamReady: number; held: number; excluded: number };
        included: Array<Record<string, unknown>>;
        held: Array<Record<string, unknown>>;
        excluded: Array<Record<string, unknown>>;
        generatedAt: string;
      }>
    >('/post-allotment/final-dataset/preview');
    return res.data.data;
  },

  async generateFinalDataset(): Promise<FinalDatasetItem> {
    const res = await apiClient.post<ApiSuccessResponse<FinalDatasetItem>>(
      '/post-allotment/final-dataset/generate',
    );
    return res.data.data;
  },

  async listFinalDatasets(): Promise<FinalDatasetItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<FinalDatasetItem[]>>(
      '/post-allotment/final-dataset',
    );
    return res.data.data;
  },

  async approveFinalDataset(
    datasetPublicId: string,
    payload: { approvalReference: string; remarks?: string },
  ) {
    const res = await apiClient.post(
      `/post-allotment/final-dataset/${datasetPublicId}/approve`,
      payload,
    );
    return res.data.data;
  },

  async lockFinalDataset(
    datasetPublicId: string,
    payload: { approvalReference: string; remarks?: string },
  ) {
    const res = await apiClient.post(
      `/post-allotment/final-dataset/${datasetPublicId}/lock`,
      payload,
    );
    return res.data.data;
  },

  async exportExamDataset(
    datasetPublicId: string,
    payload: { idempotencyKey: string; format?: 'JSON' | 'CSV' },
  ) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        idempotentReplay: boolean;
        batchCode: string;
        datasetCode: string;
        datasetVersion: number;
        approvalReference: string | null;
        exportedAt: string;
        recordCount: number;
        records: Array<Record<string, unknown>>;
      }>
    >(`/post-allotment/final-dataset/${datasetPublicId}/exam-export`, payload);
    return res.data.data;
  },
};
