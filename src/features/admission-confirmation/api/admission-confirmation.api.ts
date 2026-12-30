import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface FeeComponentItem {
  publicId: string;
  componentCode: string;
  componentName: string;
  collectedBy: 'UNIVERSITY' | 'COLLEGE';
  amountInr: string;
  isRefundable: boolean;
  isMandatory: boolean;
}

export interface FeeScheduleItem {
  publicId: string;
  scheduleCode: string;
  scheduleName: string;
  versionNumber: number;
  categoryScope: string | null;
  currency: string;
  status: string;
  admissionCycle?: { publicId: string; code: string; name: string };
  components?: FeeComponentItem[];
}

export interface StudentFeeAssessmentItem {
  publicId: string;
  assessmentVersion: number;
  grossAmountInr: string;
  waiverAmountInr: string;
  netPayableInr: string;
  currency: string;
  dueDate: string | null;
  isCurrent: boolean;
  componentBreakdown: Array<{
    componentCode: string;
    componentName: string;
    amountInr: string;
    isRefundable?: boolean;
    isMandatory?: boolean;
  }>;
}

export interface AdmissionPaymentTxItem {
  publicId: string;
  merchantOrderNo: string;
  sbiTransactionRef: string | null;
  gatewayMode: string;
  requestedAmountInr: string;
  currency: string;
  internalStatus: string;
  serverVerified: boolean;
  verifiedAt: string | null;
  receipt?: {
    receiptNumber: string;
    amountPaidInr: string;
    currency: string;
    issuedAt: string;
    receiptSnapshot?: {
      paymentMethod?: string;
      paymentChannelDetail?: string;
    } | null;
  } | null;
}

export interface AdmissionConfirmationItem {
  publicId: string;
  acceptanceReference: string | null;
  responseStatus: string;
  respondedAt?: string | null;
  responseRemarks?: string | null;
  paymentStatus: string;
  reportingStatus: string;
  reportedAt?: string | null;
  reportingMethod?: string | null;
  reportingRemarks?: string | null;
  documentVerificationStatus: string;
  joiningStatus: string;
  overallStatus: string;
  college?: { publicId: string; collegeCode: string; name: string };
  application?: {
    publicId: string;
    applicationNumber: string;
    status?: string;
    submittedAt?: string | null;
    studentProfile?: {
      fullName: string;
      dateOfBirth?: string | null;
      gender?: string | null;
      nationality?: string | null;
      placeOfBirth?: string | null;
      alternateMobile?: string | null;
      guardianName?: string | null;
      guardianMobile?: string | null;
      user?: { email?: string | null; mobile?: string | null };
      addresses?: Array<{
        addressType: string;
        addressLine1: string;
        addressLine2?: string | null;
        locality?: string | null;
        postOffice?: string | null;
        pinCode: string;
        district: string;
        state: string;
      }>;
    };
    academicRecord?: {
      qualifyingExamName: string;
      registerNumber: string;
      passingYear: number;
      resultStatus: string;
      institutionName?: string | null;
      institutionDistrict?: string | null;
      attemptCount?: number | null;
      isBettermentExam?: boolean;
      totalObtainedMarks?: string | null;
      totalMaximumMarks?: string | null;
      gradeOrResult?: string | null;
      board?: { boardCode: string; boardName: string } | null;
      stream?: { streamCode: string; streamName: string } | null;
      subjectMarks?: Array<{
        id?: number;
        subjectCodeSnapshot: string;
        subjectNameSnapshot: string;
        maximumMarksSnapshot: number;
        obtainedMarks?: string | null;
        gradeValue?: string | null;
        isOptional?: boolean;
      }>;
    } | null;
    claims?: Array<{
      publicId: string;
      claimType: string;
      claimCode: string;
      certificateNumber?: string | null;
      issuingAuthority?: string | null;
      issueDate?: string | null;
      validUntil?: string | null;
      status: string;
    }>;
    documents?: Array<{
      publicId: string;
      documentCode?: string;
      documentType?: string;
      originalFileName?: string;
      originalFilename?: string;
      documentStatus?: string;
      uploadedAt?: string;
    }>;
  };
  studentAllotment?: {
    allottedPriority: number;
    categoryCode: string;
    rankUsed: number;
    offering?: {
      collegeCourse?: {
        course?: { programmeCode: string; programmeName: string };
      };
    };
  };
  feeAssessments?: StudentFeeAssessmentItem[];
  transactions?: AdmissionPaymentTxItem[];
  documentVerifications?: Array<{
    publicId: string;
    documentCode: string;
    documentName: string;
    originalInspected: boolean;
    copyMatchesOriginal: string;
    verificationStatus: string;
    remarks: string | null;
    verifiedAt: string | null;
  }>;
  defectMemos?: Array<{
    publicId: string;
    memoReference: string;
    documentCode: string;
    defectReason: string;
    requiredCorrectiveAction: string;
    status: string;
    issuedAt?: string;
    responseDeadline?: string | null;
    resolutionRemarks?: string | null;
    resolvedAt?: string | null;
    responses?: Array<{
      publicId: string;
      responseText: string;
      correctedDocumentRef: string | null;
      submittedAt: string;
    }>;
  }>;
  joiningEvents?: Array<{
    publicId: string;
    joiningType: string;
    pendingConditions: string | null;
    provisionalDeadline: string | null;
    remarks: string | null;
    recordedAt: string;
  }>;
  statusHistory?: Array<{
    publicId: string;
    dimension: string;
    fromStatus: string | null;
    toStatus: string;
    overallStatusAfter: string;
    remarks: string | null;
    changedAt: string;
  }>;
}

export interface AdminPaymentSummaryResponse {
  summary: {
    totalTransactions: number;
    verifiedSuccessCount: number;
    pendingOrInitiatedCount: number;
    reconciliationRequiredCount: number;
    verifiedCollectedRevenueInr: string;
  };
  transactions: Array<{
    publicId: string;
    merchantOrderNo: string;
    sbiTransactionRef: string | null;
    gatewayMode: string;
    requestedAmountInr: string;
    internalStatus: string;
    serverVerified: boolean;
    receipt?: { receiptNumber: string } | null;
    admissionConfirmation?: {
      application?: {
        applicationNumber: string;
        studentProfile?: { fullName: string };
      };
      college?: { name: string };
    };
  }>;
}

export const admissionConfirmationApi = {
  async listFeeSchedules() {
    const res = await apiClient.get<ApiSuccessResponse<FeeScheduleItem[]>>(
      '/admin/admission-fee-schedules',
    );
    return res.data.data;
  },

  async createFeeSchedule(payload: {
    admissionCyclePublicId: string;
    scheduleCode: string;
    scheduleName: string;
    categoryScope?: string;
    components: Array<{
      componentCode: string;
      componentName: string;
      amountInr: number;
      collectedBy?: 'UNIVERSITY' | 'COLLEGE';
    }>;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<FeeScheduleItem>>(
      '/admin/admission-fee-schedules',
      payload,
    );
    return res.data.data;
  },

  async publishFeeSchedule(publicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<FeeScheduleItem>>(
      `/admin/admission-fee-schedules/${publicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async getAdminPaymentSummary() {
    const res = await apiClient.get<ApiSuccessResponse<AdminPaymentSummaryResponse>>(
      '/admin/payments/summary',
    );
    return res.data.data;
  },

  async getStudentConfirmation() {
    const res = await apiClient.get<ApiSuccessResponse<AdmissionConfirmationItem>>(
      '/student/my-allotment/confirmation',
    );
    return res.data.data;
  },

  async markStudentInterested(remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      '/student/my-allotment/accept',
      { remarks },
    );
    return res.data.data;
  },

  async assessStudentFee() {
    const res = await apiClient.post<ApiSuccessResponse<StudentFeeAssessmentItem>>(
      '/student/my-admission-fee/assess',
      {},
    );
    return res.data.data;
  },

  async completeDummyUniversityPayment(payload: {
    paymentMethod: 'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD';
    paymentChannelDetail?: string;
  }) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        idempotent: boolean;
        receiptNumber: string | null;
        merchantOrderNo: string | null;
        sbiTransactionRef: string | null;
        amountPaidInr: string;
        confirmation: AdmissionConfirmationItem;
      }>
    >('/student/my-admission-fee/payments/dummy', payload);
    return res.data.data;
  },

  async listAdmissionStudents() {
    const res = await apiClient.get<ApiSuccessResponse<AdmissionConfirmationItem[]>>(
      '/college/admission-students',
    );
    return res.data.data;
  },

  async getAdmissionStudentDetail(confirmationPublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}`,
    );
    return res.data.data;
  },

  async recordReporting(confirmationPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/reporting`,
      { reportingMethod: 'PHYSICAL_IN_PERSON', remarks },
    );
    return res.data.data;
  },

  async recordDocVerification(
    confirmationPublicId: string,
    payload: {
      documentCode: string;
      documentName: string;
      originalInspected: boolean;
      copyMatchesOriginal: 'YES' | 'NO' | 'NOT_APPLICABLE';
      verificationStatus: string;
      remarks?: string;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/document-verifications`,
      payload,
    );
    return res.data.data;
  },

  async issueDefectMemo(
    confirmationPublicId: string,
    payload: {
      documentCode: string;
      defectReason: string;
      requiredCorrectiveAction: string;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      `/college/admission-students/${confirmationPublicId}/defect-memos`,
      payload,
    );
    return res.data.data;
  },

  async resolveDefectMemo(
    memoPublicId: string,
    resolutionRemarks?: string,
    reAdmitToSameCollege = true,
  ) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      `/college/defect-memos/${memoPublicId}/resolve`,
      { resolutionRemarks, reAdmitToSameCollege },
    );
    return res.data.data;
  },

  async rejectDefectMemo(memoPublicId: string, resolutionRemarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      `/college/defect-memos/${memoPublicId}/reject`,
      { resolutionRemarks },
    );
    return res.data.data;
  },

  async cancelJoining(confirmationPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/cancel-joining`,
      { remarks },
    );
    return res.data.data;
  },

  async temporaryJoin(confirmationPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/temporary-join`,
      { remarks },
    );
    return res.data.data;
  },

  async permanentJoin(confirmationPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/permanent-join`,
      { remarks },
    );
    return res.data.data;
  },

  async convertToPermanent(confirmationPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionConfirmationItem>>(
      `/college/admission-students/${confirmationPublicId}/convert-to-permanent`,
      { remarks },
    );
    return res.data.data;
  },
};
