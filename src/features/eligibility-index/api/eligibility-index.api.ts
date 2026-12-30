import { apiClient } from '@/lib/api-client';
import { ApiSuccessResponse, PaginationMeta } from '@/types/api';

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

  recalculateEvaluation: async (publicId: string, reason: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseEvaluationRecord>>(
      `/course-evaluations/${publicId}/recalculate`,
      { reason },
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
