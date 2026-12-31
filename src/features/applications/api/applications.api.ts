import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export interface ApplicationWindowItem {
  publicId: string;
  applicationRouteCode: string;
  routeName: string;
  opensAt: string;
  closesAt: string;
  lateSubmissionClosesAt: string | null;
  status: 'DRAFT' | 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'CANCELLED';
  allowNewApplications: boolean;
  allowDraftEditsAfterClose: boolean;
  allowSubmissionsAfterClose: boolean;
  paymentRequired: boolean;
  declarationVersion: string;
  registrationPath: string;
  isExpired: boolean;
  isRegistrationLinkActive: boolean;
  academicYear: { publicId: string; code: string; name: string } | null;
}

export interface RegistrationWindowValidation {
  valid: boolean;
  reasonCode:
    | 'WINDOW_NOT_FOUND'
    | 'WINDOW_CLOSED'
    | 'WINDOW_NOT_PUBLISHED'
    | 'REGISTRATION_DISABLED'
    | 'WINDOW_EXPIRED'
    | 'WINDOW_NOT_OPEN_YET'
    | null;
  message: string;
  window: {
    publicId: string;
    applicationRouteCode: string;
    routeName: string;
    opensAt: string;
    closesAt: string;
    status: 'DRAFT' | 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'CANCELLED';
    allowNewApplications: boolean;
    academicYear: { publicId: string; code: string; name: string } | null;
  } | null;
}

export interface ReservationSubcategoryItem {
  publicId: string;
  code: string;
  name: string;
  rankListName: string | null;
}

export interface ReservationCategoryItem {
  publicId: string;
  code: string;
  name: string;
  rankListName: string | null;
  subcategories: ReservationSubcategoryItem[];
}

export interface StudentNotificationItem {
  publicId: string;
  eventCode: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SectionCompleteness {
  sectionCode: string;
  sectionLabel: string;
  completed: boolean;
  blocksSubmission: boolean;
  missingItems: string[];
}

export interface ApplicationCompleteness {
  completionPercentage: number;
  readyForSubmission: boolean;
  sections: SectionCompleteness[];
}

export interface StudentApplicationSummary {
  publicId: string;
  applicationNumber: string;
  applicationRouteCode: string;
  applicationVariantCode: string;
  status: string;
  paymentStatus: string;
  currentStep: string;
  completionPercentage: number;
  version: number;
  submittedAt: string | null;
  academicYear: { publicId: string; code: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface EligibleCollegeCourseOffering {
  collegeCoursePublicId: string;
  collegeProgrammeCode: string | null;
  college: {
    publicId: string;
    collegeCode: string;
    name: string;
    district: string;
    taluk: string | null;
  };
  course: {
    publicId: string;
    programmeCode: string;
    programmeName: string;
    programmeLevel: string;
  };
}

export interface EligibleCollegeCoursesResponse {
  eligibleCourseCount: number;
  activeRulesEvaluated: number;
  checkedAt: string;
  offerings: EligibleCollegeCourseOffering[];
}

export interface ApplicationOptionPreferenceItem {
  publicId: string;
  priorityOrder: number;
  collegeCoursePublicId: string;
  collegeProgrammeCode: string | null;
  college: {
    publicId: string;
    collegeCode: string;
    name: string;
    district: string;
    taluk: string | null;
  } | null;
  course: {
    publicId: string;
    programmeCode: string;
    programmeName: string;
    programmeLevel: string;
  } | null;
}

export type PaymentMethodType =
  | 'UPI'
  | 'NET_BANKING'
  | 'DEBIT_CARD'
  | 'CREDIT_CARD';

export interface ApplicationPaymentItem {
  publicId: string;
  gatewayProvider: string;
  gatewayMode: 'DUMMY' | 'SANDBOX' | 'LIVE';
  merchantOrderNo: string;
  bankReferenceNo: string | null;
  paymentMethod: PaymentMethodType;
  paymentChannelDetail: string | null;
  feeCategory: string;
  amountInr: number;
  currency: string;
  status: 'INITIATED' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  gatewayStatusCode: string | null;
  gatewayStatusMessage: string | null;
  receiptNumber: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface ApplicationPaymentSummary {
  applicationPublicId: string;
  applicationNumber: string;
  applicationStatus: string;
  paymentStatus: string;
  gatewayProvider: string;
  gatewayMode: 'DUMMY' | 'SANDBOX' | 'LIVE';
  feeCategory: 'SC_ST' | 'GENERAL';
  amountInr: number;
  currency: string;
  payments: ApplicationPaymentItem[];
}

export interface StudentOptionWithIndexItem {
  publicId: string;
  priorityOrder: number;
  collegeCoursePublicId: string;
  college: {
    publicId: string;
    collegeCode: string;
    name: string;
    district: string;
  };
  course: {
    publicId: string;
    programmeCode: string;
    programmeName: string;
    programmeLevel: string;
  };
  indexSource: 'OFFICIAL' | 'PROVISIONAL' | 'PENDING';
  eligibilityStatus: string;
  calculationStatus: string;
  baseIndexMark: number | null;
  totalWeightage: number;
  attemptDeduction: number;
  finalIndexMark: number | null;
}

export interface StudentApplicationOptionsIndexGroup {
  applicationPublicId: string;
  applicationNumber: string;
  applicationRouteCode: string;
  status: string;
  paymentStatus: string;
  academicYear: { publicId: string; code: string; name: string } | null;
  options: StudentOptionWithIndexItem[];
}

export interface ApplicationDocumentItem {
  publicId: string;
  documentCode: string;
  originalFileName: string;
  mimeType: string;
  fileExtension: string;
  fileSizeBytes: number;
  documentStatus: string;
  versionNumber: number;
  uploadedAt: string;
}

export interface ApplicationIndexEvaluationItem {
  publicId: string;
  course: {
    publicId: string;
    programmeCode: string;
    programmeName: string;
    programmeLevel: string;
  } | null;
  eligibilityStatus: string;
  calculationStatus: string;
  baseIndexMark: number | null;
  totalWeightage: number;
  attemptDeduction: number;
  finalRankingMark: number | null;
  ruleVersion: number;
  calculationCompletedAt: string;
  resultSnapshot: {
    ruleName?: string;
    collegeApplied?: {
      publicId: string;
      name: string;
      district: string;
      taluk: string | null;
    } | null;
    indexBreakdown?: Array<{
      componentCode: string;
      label: string;
      formula: string;
      value: number;
    }>;
    weightageBreakdown?: Array<{
      claimCode: string;
      name: string;
      appliedMarks: number;
      status: string;
      reason: string;
    }>;
    attemptBreakdown?: {
      attemptCount: number;
      isBettermentExam: boolean;
      deductionApplied: number;
      explanation: string;
    };
  } | null;
}

export interface FullApplicationDetail extends StudentApplicationSummary {
  lockedAt: string | null;
  declarationAcceptedAt: string | null;
  declarationVersion: string | null;
  completeness: ApplicationCompleteness;
  declaration?: { version: string; text: string };
  paymentRequired?: boolean;
  personal: {
    publicId: string;
    fullName: string;
    email: string | null;
    mobile: string | null;
    dateOfBirth: string | null;
    gender: string | null;
    nationality: string | null;
    placeOfBirth: string | null;
    alternateMobile: string | null;
    guardianName: string | null;
    guardianMobile: string | null;
  } | null;
  addresses: Array<{
    addressType: 'COMMUNICATION' | 'PERMANENT';
    addressLine1: string;
    addressLine2: string | null;
    locality: string | null;
    postOffice: string | null;
    pinCode: string;
    district: string;
    state: string;
    countryCode: string;
  }>;
  academicRecord: {
    boardPublicId: string | null;
    boardName: string | null;
    schemePublicId: string | null;
    schemeName: string | null;
    boardStreamPublicId: string | null;
    streamName: string | null;
    qualifyingExamName: string;
    registerNumber: string;
    passingYear: number;
    resultStatus: 'PASSED' | 'RESULT_AWAITED';
    institutionName: string | null;
    institutionDistrict: string | null;
    attemptCount: number | null;
    isBettermentExam: boolean;
    totalObtainedMarks: number | null;
    totalMaximumMarks: number | null;
    gradeOrResult: string | null;
    subjectMarks: Array<{
      subjectCode: string;
      subjectName: string;
      isLanguage: boolean;
      languageType: string | null;
      marksStructure: string;
      maximumMarks: number;
      theoryMax: number | null;
      practicalMax: number | null;
      internalMax: number | null;
      theoryObtained: number | null;
      practicalObtained: number | null;
      internalObtained: number | null;
      obtainedMarks: number | null;
      gradeValue: string | null;
      isOptional: boolean;
    }>;
  } | null;
  claims: Array<{
    publicId: string;
    claimType: 'RESERVATION' | 'WEIGHTAGE' | 'SPECIAL_CATEGORY';
    claimCode: string;
    certificateNumber: string | null;
    issuingAuthority: string | null;
    issueDate: string | null;
    validUntil: string | null;
    status: string;
    declaredAt: string;
  }>;
  documents: ApplicationDocumentItem[];
  payments?: ApplicationPaymentItem[];
  options?: ApplicationOptionPreferenceItem[];
  indexEvaluations?: ApplicationIndexEvaluationItem[];
  admissionJourney?: StudentAdmissionJourney;
}

export interface StudentAdmissionJourney {
  allotments: Array<{
    publicId: string;
    roundNumber: number;
    roundName: string;
    roundType: string;
    runNumber: string;
    runMode: string;
    collegeName: string;
    collegeCode: string;
    programmeCode: string;
    programmeName: string;
    poolCode: string;
    categoryCode: string;
    seatType: string;
    allottedPriority: number;
    rankUsed: number;
    status: string;
    isCurrent: boolean;
    allottedAt: string | null;
    confirmationPublicId: string | null;
    acceptanceReference: string | null;
    responseStatus: string | null;
    respondedAt: string | null;
    paymentStatus: string | null;
    reportingStatus: string | null;
    reportedAt: string | null;
    documentVerificationStatus: string | null;
    joiningStatus: string | null;
    overallStatus: string | null;
  }>;
  spotAdmissions: Array<{
    publicId: string;
    allocationReference: string;
    sessionCode: string;
    approvalOrderReference: string;
    collegeName: string;
    collegeCode: string;
    programmeCode: string;
    programmeName: string;
    poolCode: string;
    categoryCode: string;
    seatType: string;
    status: string;
    allocatedAt: string | null;
    remarks: string | null;
    joiningStatus: string | null;
    overallStatus: string | null;
  }>;
  quotaAdmissions: Array<{
    publicId: string;
    proposalReference: string;
    collegeName: string;
    collegeCode: string;
    programmeCode: string;
    programmeName: string;
    poolCode: string;
    categoryCode: string;
    seatType: string;
    policyOrderReference: string;
    evidenceReference: string | null;
    studentConsentRecorded: boolean;
    status: string;
    submittedAt: string | null;
    decidedAt: string | null;
    decisionRemarks: string | null;
  }>;
  defectMemos: Array<{
    publicId: string;
    memoReference: string;
    documentCode: string;
    defectReason: string;
    requiredCorrectiveAction: string;
    status: string;
    isBlockingJoining: boolean;
    issuedAt: string | null;
    resolvedAt: string | null;
    resolutionRemarks: string | null;
    collegeName: string;
  }>;
  transferCertificates: Array<{
    publicId: string;
    tcNumber: string;
    collegeName: string;
    programmeName: string | null;
    issueDate: string;
    reason: string;
    status: string;
    isActive: boolean;
    versionNumber: number;
  }>;
}

export interface AdminApplicationListItem {
  publicId: string;
  applicationNumber: string;
  studentName: string;
  maskedEmail: string | null;
  academicYear: string | null;
  applicationRouteCode: string;
  boardName: string | null;
  streamName: string | null;
  status: string;
  paymentStatus: string;
  completionPercentage: number;
  submittedAt: string | null;
  updatedAt: string;
}

export const applicationsApi = {
  // Public student registration
  async getRegistrationWindow(
    windowPublicId: string,
  ): Promise<RegistrationWindowValidation> {
    const res = await apiClient.get<
      ApiSuccessResponse<RegistrationWindowValidation>
    >(`/auth/registration-window/${encodeURIComponent(windowPublicId)}`);
    return res.data.data;
  },

  async registerStudent(payload: {
    fullName: string;
    email: string;
    mobile: string;
    password: string;
    consentAccepted: boolean;
    preferredChannel?: 'EMAIL' | 'SMS';
    windowPublicId?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<{
      userPublicId: string;
      destinationMasked: string;
      message: string;
    }>>('/auth/student-register', payload);
    return res.data.data;
  },

  async verifyContact(payload: { identifier: string; otp: string }) {
    const res = await apiClient.post<ApiSuccessResponse<{ verified: boolean; message: string }>>(
      '/auth/verify-contact',
      payload,
    );
    return res.data.data;
  },

  async resendVerification(payload: { identifier: string }) {
    const res = await apiClient.post<ApiSuccessResponse<{ message: string }>>(
      '/auth/resend-verification',
      payload,
    );
    return res.data.data;
  },

  // Student portal
  async listReservationCategories(): Promise<ReservationCategoryItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<ReservationCategoryItem[]>>(
      '/student/reservation-categories',
    );
    return res.data.data;
  },

  async listOpenWindows(): Promise<ApplicationWindowItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<ApplicationWindowItem[]>>(
      '/student/application-windows',
    );
    return res.data.data;
  },

  async listNotifications(): Promise<StudentNotificationItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<StudentNotificationItem[]>>(
      '/student/notifications',
    );
    return res.data.data;
  },

  async listOwnApplications(): Promise<StudentApplicationSummary[]> {
    const res = await apiClient.get<ApiSuccessResponse<StudentApplicationSummary[]>>(
      '/student/applications',
    );
    return res.data.data;
  },

  async getOwnOptionsWithIndexMarks(): Promise<
    StudentApplicationOptionsIndexGroup[]
  > {
    const res = await apiClient.get<
      ApiSuccessResponse<StudentApplicationOptionsIndexGroup[]>
    >('/student/my-options-index-marks');
    return res.data.data;
  },

  async createApplication(payload: {
    academicYearPublicId: string;
    applicationRouteCode: string;
  }): Promise<FullApplicationDetail> {
    const res = await apiClient.post<ApiSuccessResponse<FullApplicationDetail>>(
      '/student/applications',
      payload,
    );
    return res.data.data;
  },

  async getOwnApplication(publicId: string): Promise<FullApplicationDetail> {
    const res = await apiClient.get<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}`,
    );
    return res.data.data;
  },

  async getPreview(publicId: string): Promise<FullApplicationDetail> {
    const res = await apiClient.get<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/preview`,
    );
    return res.data.data;
  },

  async savePersonal(publicId: string, payload: Record<string, unknown>): Promise<FullApplicationDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/sections/personal`,
      payload,
    );
    return res.data.data;
  },

  async saveAddresses(publicId: string, payload: Record<string, unknown>): Promise<FullApplicationDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/sections/address`,
      payload,
    );
    return res.data.data;
  },

  async saveAcademicRecord(publicId: string, payload: Record<string, unknown>): Promise<FullApplicationDetail> {
    const res = await apiClient.put<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/academic-record`,
      payload,
    );
    return res.data.data;
  },

  async saveSubjectMarks(publicId: string, payload: Record<string, unknown>): Promise<FullApplicationDetail> {
    const res = await apiClient.put<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/subject-marks`,
      payload,
    );
    return res.data.data;
  },

  async saveClaims(publicId: string, payload: Record<string, unknown>): Promise<FullApplicationDetail> {
    const res = await apiClient.put<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/claims`,
      payload,
    );
    return res.data.data;
  },

  async getEligibleCollegeCourses(
    publicId: string,
  ): Promise<EligibleCollegeCoursesResponse> {
    const res = await apiClient.get<
      ApiSuccessResponse<EligibleCollegeCoursesResponse>
    >(`/student/applications/${publicId}/eligible-college-courses`);
    return res.data.data;
  },

  async saveOptions(
    publicId: string,
    payload: {
      options: Array<{ collegeCoursePublicId: string }>;
      expectedVersion?: number;
    },
  ): Promise<FullApplicationDetail> {
    const res = await apiClient.put<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/options`,
      payload,
    );
    return res.data.data;
  },

  async uploadDocument(
    publicId: string,
    documentCode: string,
    file: File,
  ): Promise<ApplicationDocumentItem> {
    const formData = new FormData();
    formData.append('documentCode', documentCode);
    formData.append('file', file);
    const res = await apiClient.post<ApiSuccessResponse<ApplicationDocumentItem>>(
      `/student/applications/${publicId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return res.data.data;
  },

  async removeDocument(publicId: string, documentPublicId: string): Promise<void> {
    await apiClient.delete(
      `/student/applications/${publicId}/documents/${documentPublicId}`,
    );
  },

  async fetchDocumentBlobUrl(
    publicId: string,
    documentPublicId: string,
  ): Promise<string> {
    const res = await apiClient.get(
      `/student/applications/${publicId}/documents/${documentPublicId}/download`,
      { responseType: 'blob' },
    );
    return URL.createObjectURL(res.data as Blob);
  },

  async submitApplication(
    publicId: string,
    payload: { declarationAccepted: boolean; expectedVersion?: number },
  ): Promise<FullApplicationDetail> {
    const res = await apiClient.post<ApiSuccessResponse<FullApplicationDetail>>(
      `/student/applications/${publicId}/submit`,
      payload,
    );
    return res.data.data;
  },

  async getPaymentSummary(publicId: string): Promise<ApplicationPaymentSummary> {
    const res = await apiClient.get<ApiSuccessResponse<ApplicationPaymentSummary>>(
      `/student/applications/${publicId}/payment-summary`,
    );
    return res.data.data;
  },

  async completeDummyPayment(
    publicId: string,
    payload: {
      paymentMethod: PaymentMethodType;
      paymentChannelDetail?: string;
    },
  ): Promise<{
    payment: ApplicationPaymentItem;
    application: FullApplicationDetail;
  }> {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        payment: ApplicationPaymentItem;
        application: FullApplicationDetail;
      }>
    >(`/student/applications/${publicId}/payments/dummy`, payload);
    return res.data.data;
  },

  // Admin
  async adminListWindows(): Promise<ApplicationWindowItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<ApplicationWindowItem[]>>(
      '/admin/application-windows',
    );
    return res.data.data;
  },

  async adminUpsertWindow(payload: Record<string, unknown>): Promise<ApplicationWindowItem> {
    const res = await apiClient.put<ApiSuccessResponse<ApplicationWindowItem>>(
      '/admin/application-windows',
      payload,
    );
    return res.data.data;
  },

  async adminListApplications(
    params: Record<string, string | number | undefined>,
  ): Promise<PaginatedResponse<AdminApplicationListItem>> {
    const res = await apiClient.get<ApiSuccessResponse<AdminApplicationListItem[]>>(
      '/admin/applications',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },

  async adminGetApplication(publicId: string): Promise<FullApplicationDetail> {
    const res = await apiClient.get<ApiSuccessResponse<FullApplicationDetail>>(
      `/admin/applications/${publicId}`,
    );
    return res.data.data;
  },

  async adminListAvailableCollegeCourses(): Promise<EligibleCollegeCourseOffering[]> {
    const res = await apiClient.get<ApiSuccessResponse<EligibleCollegeCourseOffering[]>>(
      '/admin/applications/available-college-courses',
    );
    return res.data.data;
  },

  async adminUpdateApplication(
    publicId: string,
    payload: {
      personal?: {
        fullName?: string;
        dateOfBirth?: string;
        gender?: string;
        nationality?: string;
        placeOfBirth?: string;
        alternateMobile?: string;
        guardianName?: string;
        guardianMobile?: string;
      };
      addresses?: Array<{
        addressType: 'COMMUNICATION' | 'PERMANENT';
        addressLine1: string;
        addressLine2?: string;
        locality?: string;
        postOffice?: string;
        pinCode: string;
        district: string;
        state?: string;
        countryCode?: string;
      }>;
      academicRecord?: {
        qualifyingExamName?: string;
        registerNumber?: string;
        passingYear?: number;
        resultStatus?: 'PASSED' | 'RESULT_AWAITED';
        institutionName?: string;
        institutionDistrict?: string;
        attemptCount?: number;
        isBettermentExam?: boolean;
      };
      subjectMarks?: Array<{ subjectCode: string; obtainedMarks: number }>;
      claims?: Array<{
        claimType: 'RESERVATION' | 'WEIGHTAGE' | 'SPECIAL_CATEGORY';
        claimCode: string;
        certificateNumber?: string;
        issuingAuthority?: string;
        issueDate?: string;
        validUntil?: string;
        status?: 'DECLARED' | 'DOCUMENT_UPLOADED' | 'PENDING_REVIEW';
      }>;
      options?: Array<{ collegeCoursePublicId: string }>;
      status?: string;
      paymentStatus?: string;
      editNote?: string;
    },
  ): Promise<FullApplicationDetail> {
    const res = await apiClient.patch<ApiSuccessResponse<FullApplicationDetail>>(
      `/admin/applications/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  async adminGetStatusHistory(publicId: string) {
    const res = await apiClient.get<
      ApiSuccessResponse<
        Array<{
          fromStatus: string | null;
          toStatus: string;
          reasonCode: string | null;
          safeNote: string | null;
          changedAt: string;
        }>
      >
    >(`/admin/applications/${publicId}/status-history`);
    return res.data.data;
  },

  // --- Student Correction Fee & Post-Submission Requests ---
  async getStudentCorrectionHub() {
    const res = await apiClient.get<
      ApiSuccessResponse<StudentCorrectionHubResponse>
    >('/section/student/correction-hub');
    return res.data.data;
  },

  async payStudentCorrectionFeeDummy(payload: {
    paymentMethod: 'UPI' | 'NET_BANKING' | 'DEBIT_CARD' | 'CREDIT_CARD';
    paymentChannelDetail?: string;
  }) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        idempotent: boolean;
        receiptNumber: string | null;
        merchantOrderNo: string;
        bankReferenceNo: string | null;
        amountInr: string;
        paidAt: string | null;
      }>
    >('/section/student/correction-fee/pay-dummy', payload);
    return res.data.data;
  },

  async submitStudentReconsiderRequest(payload: {
    reason: string;
    missedReasonCategory?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      '/section/student/reconsider-requests',
      payload,
    );
    return res.data.data;
  },

  async submitStudentProfileCorrectionRequest(payload: {
    fieldName: string;
    requestedValue: string;
    explanation: string;
    evidenceReference?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      '/section/student/profile-correction-requests',
      payload,
    );
    return res.data.data;
  },

  async listStudentRefunds() {
    const res = await apiClient.get<ApiSuccessResponse<StudentRefundsResponse>>(
      '/section/student/refunds',
    );
    return res.data.data;
  },

  async submitStudentRefundRequest(payload: {
    paymentSourceType:
      | 'APPLICATION_FEE'
      | 'CORRECTION_FEE'
      | 'UNIVERSITY_ADMISSION_FEE';
    paymentPublicId: string;
    requestedAmountInr: string;
    reason: string;
    bankAccountHolder: string;
    bankName: string;
    bankAccountNumber: string;
    bankIfscCode: string;
    bankBranch?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<unknown>>(
      '/section/student/refunds',
      payload,
    );
    return res.data.data;
  },
};

export interface StudentCorrectionHubResponse {
  application: {
    publicId: string;
    applicationNumber: string;
    status: string;
    paymentStatus: string;
    version: number;
    profile: {
      fullName: string;
      dateOfBirth: string;
      gender: string;
      nationality: string;
      placeOfBirth: string;
      alternateMobile: string;
      guardianName: string;
      guardianMobile: string;
    };
  } | null;
  correctionFee: {
    amountInr: string;
    currency: string;
    isPaid: boolean;
    payment: {
      publicId: string;
      merchantOrderNo: string;
      bankReferenceNo: string | null;
      receiptNumber: string | null;
      paymentMethod: string;
      paymentChannelDetail: string | null;
      amountInr: string;
      currency: string;
      paidAt: string | null;
      gatewayMode: string;
    } | null;
  };
  reconsiderEligibility?: {
    eligible: boolean;
    reason: string;
  };
  reconsiderRequests: Array<{
    publicId: string;
    memoNumber: string;
    applicationNumber: string;
    missedReasonCategory: string | null;
    reason: string;
    status: string;
    decisionRemarks: string | null;
    validUntil: string | null;
    issuedAt: string | null;
    createdAt: string;
  }>;
  profileCorrectionRequests: Array<{
    publicId: string;
    requestNumber: string;
    fieldName: string;
    existingValue: string | null;
    requestedValue: string;
    explanation: string;
    evidenceReference: string | null;
    status: string;
    decisionRemarks: string | null;
    decidedAt: string | null;
    createdAt: string;
  }>;
}

export interface StudentRefundsResponse {
  eligiblePayments: Array<{
    paymentSourceType:
      | 'APPLICATION_FEE'
      | 'CORRECTION_FEE'
      | 'UNIVERSITY_ADMISSION_FEE';
    paymentPublicId: string;
    label: string;
    merchantOrderNo: string;
    receiptNumber: string | null;
    amountInr: string;
    paidAt: string | null;
    alreadyRefundRequested: boolean;
  }>;
  refundRequests: Array<{
    publicId: string;
    refundReference: string;
    applicationNumber: string;
    paymentSourceType: string;
    paymentLabel: string;
    merchantOrderNo: string;
    paidAmountInr: string;
    requestedAmountInr: string;
    approvedAmountInr: string | null;
    reason: string;
    status: string;
    remarks: string | null;
    financeOrGatewayReference: string | null;
    bankDetails: {
      accountHolder: string;
      bankName: string;
      accountNumber: string;
      ifscCode: string;
      branch: string | null;
    } | null;
    createdAt: string;
    reviewedAt: string | null;
    reconciledAt: string | null;
  }>;
}
