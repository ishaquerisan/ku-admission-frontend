import { apiClient } from '@/lib/api-client';
import { ApiSuccessResponse, PaginationMeta } from '@/types/api';

export type RuleSetStatus =
  | 'DRAFT'
  | 'TESTED'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'RETIRED';

export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'NOT_ELIGIBLE'
  | 'CONDITIONALLY_ELIGIBLE'
  | 'REQUIRES_REVIEW'
  | 'NOT_EVALUATED';

export type CalculationStatus =
  | 'CALCULATED'
  | 'NOT_ELIGIBLE'
  | 'PENDING_DATA'
  | 'REQUIRES_REVIEW'
  | 'RULE_NOT_CONFIGURED'
  | 'CALCULATION_ERROR'
  | 'SUPERSEDED';

export interface CalculationRuleSetItem {
  id: number;
  publicId: string;
  academicYearId: number;
  ruleSetCode: string;
  name: string;
  description: string | null;
  versionNumber: number;
  status: RuleSetStatus;
  precisionScale: number;
  roundingMode: 'NONE' | 'HALF_UP' | 'HALF_EVEN';
  allowStudentPreview: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  createdAt: string;
  academicYear?: { id: number; name: string; code: string };
  eligibilityRules?: Array<{
    id: number;
    publicId: string;
    courseId: number;
    ruleCode: string;
    ruleName: string;
    passRequired: boolean;
    minimumPercentage: string | null;
    status: string;
    course?: { id: number; programmeCode: string; programmeName: string };
  }>;
  boardRules?: Array<{
    id: number;
    publicId: string;
    educationBoardId: number;
    ruleCode: string;
    baseTotalMethod: string;
    normalizationTarget: string | null;
    board?: { id: number; boardCode: string; boardName: string };
  }>;
  indexRules?: Array<{
    id: number;
    publicId: string;
    courseId: number;
    educationBoardId: number | null;
    ruleCode: string;
    formulaLabel: string;
    subjectAdjustmentMethod: string;
    priority: number;
    course?: { id: number; programmeCode: string; programmeName: string };
  }>;
  weightageRules?: Array<{
    id: number;
    publicId: string;
    claimCode: string;
    name: string;
    bonusMarks: string;
    combinationGroup: string | null;
    maxInGroup: number;
    evidenceRequired: boolean;
  }>;
  attemptDeductionRule?: {
    deductionPerAttempt: string;
    maximumDeduction: string;
    firstAttemptFree: boolean;
    excludeBetterment: boolean;
  } | null;
}

export interface EligibilityCheckDetail {
  conditionCode: string;
  description: string;
  expectedRule: string;
  actualValue: string;
  result: 'PASS' | 'FAIL' | 'PENDING' | 'NOT_APPLICABLE';
  explanation: string;
}

export interface IndexComponentBreakdown {
  componentCode: string;
  label: string;
  formula: string;
  value: number;
}

export interface WeightageEvaluationItem {
  claimCode: string;
  name: string;
  combinationGroup: string | null;
  bonusMarksConfigured: number;
  appliedMarks: number;
  status: string;
  reason: string;
}

export interface EvaluationResultSnapshot {
  eligibilityStatus: EligibilityStatus;
  calculationStatus: CalculationStatus;
  baseIndexMark: number | null;
  totalWeightage: number;
  attemptDeduction: number;
  finalRankingMark: number | null;
  errorCode: string | null;
  errorMessageSafe: string | null;
  eligibilityChecks: EligibilityCheckDetail[];
  indexBreakdown: IndexComponentBreakdown[];
  weightageBreakdown: WeightageEvaluationItem[];
  attemptBreakdown?: {
    attemptCount: number;
    isBettermentExam: boolean;
    deductionApplied: number;
    explanation: string;
  };
  tieBreakValues?: {
    concernedSubjectMarks: number | null;
    englishMarks: number | null;
    dateOfBirth: string | null;
  };
}

export interface CourseEvaluationRecord {
  id: number;
  publicId: string;
  ruleVersion: number;
  evaluationMode: 'PREVIEW' | 'OFFICIAL' | 'RECALCULATION';
  isCurrent: boolean;
  eligibilityStatus: EligibilityStatus;
  calculationStatus: CalculationStatus;
  baseIndexMark: number | null;
  totalWeightage: number;
  attemptDeduction: number;
  finalRankingMark: number | null;
  errorCode: string | null;
  errorMessageSafe: string | null;
  calculationCompletedAt: string;
  resultSnapshot: EvaluationResultSnapshot | null;
  application?: {
    publicId: string;
    applicationNumber: string;
    studentProfile?: { fullName: string };
  };
  course?: {
    id: number;
    publicId: string;
    programmeCode: string;
    programmeName: string;
  };
  ruleSet?: {
    publicId: string;
    ruleSetCode: string;
    versionNumber: number;
  };
}

export interface CalculationBatchRecord {
  publicId: string;
  status: string;
  totalCount: number;
  processedCount: number;
  successCount: number;
  failedCount: number;
  reviewCount: number;
  startedAt: string;
  completedAt: string | null;
  failureSummary: string | null;
  academicYear?: { name: string };
  course?: { programmeCode: string; programmeName: string };
  ruleSet?: { ruleSetCode: string; versionNumber: number };
}

export interface StudentCoursePreviewResult extends EvaluationResultSnapshot {
  isPreview: boolean;
  disclaimer: string;
  ruleSetVersion?: number;
  coursePublicId: string;
  courseCode?: string;
  courseName: string;
}

export const eligibilityIndexApi = {
  listRuleSets: async (params?: { academicYearId?: number; status?: string }) => {
    const res = await apiClient.get<ApiSuccessResponse<CalculationRuleSetItem[]>>(
      '/calculation-rule-sets',
      { params },
    );
    return res.data.data;
  },

  getRuleSet: async (publicId: string) => {
    const res = await apiClient.get<ApiSuccessResponse<CalculationRuleSetItem>>(
      `/calculation-rule-sets/${publicId}`,
    );
    return res.data.data;
  },

  createRuleSet: async (payload: {
    academicYearPublicId: string;
    ruleSetCode: string;
    name: string;
    description?: string;
    versionNumber?: number;
    precisionScale?: number;
    roundingMode?: 'NONE' | 'HALF_UP' | 'HALF_EVEN';
    allowStudentPreview?: boolean;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<CalculationRuleSetItem>>(
      '/calculation-rule-sets',
      payload,
    );
    return res.data.data;
  },

  upsertBoardRule: async (
    publicId: string,
    payload: {
      educationBoardId: number;
      ruleCode: string;
      baseTotalMethod: 'SUM_SUBJECTS' | 'NORMALIZE_TO_TARGET' | 'VHSE_COMPOSITION';
      normalizationTarget?: number | null;
    },
  ) => {
    const res = await apiClient.put<ApiSuccessResponse<unknown>>(
      `/calculation-rule-sets/${publicId}/board-rules`,
      payload,
    );
    return res.data.data;
  },

  upsertEligibilityRule: async (
    publicId: string,
    payload: {
      courseId: number;
      ruleCode: string;
      ruleName: string;
      passRequired: boolean;
      minimumPercentage?: number | null;
      requiredSubjectsConfig?: Array<{ subjectCodes: string[]; label?: string }>;
    },
  ) => {
    const res = await apiClient.put<ApiSuccessResponse<unknown>>(
      `/calculation-rule-sets/${publicId}/eligibility-rules`,
      payload,
    );
    return res.data.data;
  },

  upsertIndexRule: async (
    publicId: string,
    payload: {
      courseId: number;
      educationBoardId?: number | null;
      ruleCode: string;
      formulaLabel: string;
      subjectAdjustmentMethod:
        | 'NONE'
        | 'RAW_SUBJECT_MARK'
        | 'SUBJECT_PERCENTAGE_MULTIPLIER'
        | 'SUBJECT_RAW_MULTIPLIER'
        | 'CUSTOM_OPERANDS';
      subjectOperandsJson?: Array<{
        roleCode: string;
        subjectCodes: string[];
        operator: 'RAW' | 'PERCENTAGE_MULTIPLIER' | 'RAW_MULTIPLIER';
        factor: number;
        required?: boolean;
      }>;
    },
  ) => {
    const res = await apiClient.put<ApiSuccessResponse<unknown>>(
      `/calculation-rule-sets/${publicId}/programme-index-rules`,
      payload,
    );
    return res.data.data;
  },

  upsertWeightageRule: async (
    publicId: string,
    payload: {
      claimCode: string;
      name: string;
      bonusMarks: number;
      combinationGroup?: string | null;
      maxInGroup?: number;
      evidenceRequired?: boolean;
    },
  ) => {
    const res = await apiClient.put<ApiSuccessResponse<unknown>>(
      `/calculation-rule-sets/${publicId}/weightage-rules`,
      payload,
    );
    return res.data.data;
  },

  upsertAttemptDeductionRule: async (
    publicId: string,
    payload: {
      deductionPerAttempt: number;
      maximumDeduction: number;
      firstAttemptFree: boolean;
      excludeBetterment: boolean;
    },
  ) => {
    const res = await apiClient.put<ApiSuccessResponse<unknown>>(
      `/calculation-rule-sets/${publicId}/attempt-deduction-rule`,
      payload,
    );
    return res.data.data;
  },

  validateRuleSet: async (publicId: string) => {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        totalActiveCourses: number;
        eligibilityCoverageCount: number;
        indexCoverageCount: number;
        warnings: string[];
        isReadyForSubmission: boolean;
      }>
    >(`/calculation-rule-sets/${publicId}/validate`);
    return res.data.data;
  },

  simulateRuleSet: async (
    publicId: string,
    payload: {
      coursePublicId: string;
      boardPublicId: string;
      resultStatus: string;
      attemptCount: number;
      isBettermentExam: boolean;
      subjectMarks: Array<{
        subjectCode: string;
        subjectName: string;
        maximumMarks: number;
        obtainedMarks: number;
      }>;
      claims?: Array<{
        claimType: string;
        claimCode: string;
        isClaimed: boolean;
        hasDocument: boolean;
      }>;
    },
  ) => {
    const res = await apiClient.post<ApiSuccessResponse<EvaluationResultSnapshot>>(
      `/calculation-rule-sets/${publicId}/simulate`,
      payload,
    );
    return res.data.data;
  },

  submitRuleSet: async (publicId: string, remarks?: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CalculationRuleSetItem>>(
      `/calculation-rule-sets/${publicId}/submit`,
      { remarks },
    );
    return res.data.data;
  },

  approveRuleSet: async (publicId: string, remarks?: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CalculationRuleSetItem>>(
      `/calculation-rule-sets/${publicId}/approve`,
      { remarks },
    );
    return res.data.data;
  },

  publishRuleSet: async (publicId: string, remarks?: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CalculationRuleSetItem>>(
      `/calculation-rule-sets/${publicId}/publish`,
      { remarks },
    );
    return res.data.data;
  },

  listEvaluations: async (params?: {
    page?: number;
    limit?: number;
    academicYearPublicId?: string;
    coursePublicId?: string;
    collegePublicId?: string;
    search?: string;
    eligibilityStatus?: string;
    calculationStatus?: string;
  }) => {
    const res = await apiClient.get<
      ApiSuccessResponse<{ data: CourseEvaluationRecord[]; meta: PaginationMeta }>
    >('/course-evaluations', { params });
    return res.data.data;
  },

  getEvaluation: async (publicId: string) => {
    const res = await apiClient.get<ApiSuccessResponse<CourseEvaluationRecord>>(
      `/course-evaluations/${publicId}`,
    );
    return res.data.data;
  },

  recalculateEvaluation: async (publicId: string, reason: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseEvaluationRecord>>(
      `/course-evaluations/${publicId}/recalculate`,
      { reason },
    );
    return res.data.data;
  },

  runBatch: async (payload: {
    academicYearPublicId: string;
    coursePublicId: string;
    ruleSetPublicId?: string;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<CalculationBatchRecord>>(
      '/calculation-batches',
      payload,
    );
    return res.data.data;
  },

  listBatches: async (academicYearId?: number) => {
    const res = await apiClient.get<ApiSuccessResponse<CalculationBatchRecord[]>>(
      '/calculation-batches',
      { params: academicYearId ? { academicYearId } : undefined },
    );
    return res.data.data;
  },

  previewCourseForStudent: async (applicationPublicId: string, coursePublicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<StudentCoursePreviewResult>>(
      `/student/applications/${applicationPublicId}/preview-course/${coursePublicId}`,
    );
    return res.data.data;
  },
};
