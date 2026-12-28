import { apiClient } from '@/lib/api-client';
import { ApiSuccessResponse } from '@/types/api';

export type CourseIndexRuleStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE';

export type IndexComponentType =
  | 'QUALIFYING_TOTAL'
  | 'NORMALIZED_TOTAL'
  | 'SUBJECT_MARK_ADDITION'
  | 'SUBJECT_PERCENTAGE_ADDITION'
  | 'SUBJECT_MULTIPLIER'
  | 'WEIGHTAGE_BONUS'
  | 'ATTEMPT_DEDUCTION'
  | 'CUSTOM_COMPONENT';

export type IndexComponentOperation = 'SET_BASE' | 'ADD' | 'SUBTRACT';

export interface CourseIndexComponentItem {
  publicId?: string;
  componentType: IndexComponentType;
  subjectPublicId?: string | null;
  subject?: { publicId: string; subjectCode: string; subjectName: string } | null;
  operation: IndexComponentOperation;
  multiplier?: number | string | null;
  percentage?: number | string | null;
  fixedValue?: number | string | null;
  sequence: number;
  configuration?: Record<string, unknown> | null;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface CourseIndexRuleItem {
  publicId: string;
  ruleName: string;
  description: string | null;
  qualificationName: string | null;
  version: number;
  status: CourseIndexRuleStatus;
  precisionScale: number;
  roundingMode: 'NONE' | 'HALF_UP' | 'HALF_EVEN';
  course?: { publicId: string; programmeCode: string; programmeName: string };
  board?: { publicId: string; boardCode: string; boardName: string } | null;
  components: CourseIndexComponentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface IndexPreviewResponse {
  isPreview: boolean;
  disclaimer?: string;
  courseId: number;
  coursePublicId: string;
  courseName: string;
  ruleVersion: number;
  ruleName: string;
  baseCalculation: {
    label: string;
    formula: string;
    value: number;
  };
  subjectContributions: Array<{
    subject: string;
    subjectCode: string;
    obtainedMark: number;
    maximumMark: number;
    operation: string;
    multiplier: number;
    contribution: number;
    formula: string;
  }>;
  weightage: {
    total: number;
    items: Array<{
      claimCode: string;
      name: string;
      appliedMarks: number;
      status: string;
      reason: string;
    }>;
  };
  attemptDeduction: {
    attempts: number;
    isBettermentExam: boolean;
    deduction: number;
    explanation: string;
  };
  finalIndexMark: number;
}

export const courseIndexRulesApi = {
  listRules: async (params?: {
    coursePublicId?: string;
    boardPublicId?: string;
    status?: string;
  }) => {
    const res = await apiClient.get<ApiSuccessResponse<CourseIndexRuleItem[]>>(
      '/index-rules',
      { params },
    );
    return res.data.data;
  },

  createRule: async (payload: {
    coursePublicId: string;
    boardPublicId?: string | null;
    qualificationName?: string | null;
    ruleName: string;
    description?: string | null;
    precisionScale?: number;
    roundingMode?: 'NONE' | 'HALF_UP' | 'HALF_EVEN';
    components: Array<{
      componentType: IndexComponentType;
      subjectPublicId?: string | null;
      operation: IndexComponentOperation;
      multiplier?: number | null;
      percentage?: number | null;
      fixedValue?: number | null;
      sequence: number;
      configuration?: Record<string, unknown> | null;
      status: 'ACTIVE' | 'INACTIVE';
    }>;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseIndexRuleItem>>(
      '/index-rules',
      payload,
    );
    return res.data.data;
  },

  updateRule: async (
    publicId: string,
    payload: {
      ruleName?: string;
      description?: string | null;
      qualificationName?: string | null;
      precisionScale?: number;
      roundingMode?: 'NONE' | 'HALF_UP' | 'HALF_EVEN';
      components?: Array<{
        componentType: IndexComponentType;
        subjectPublicId?: string | null;
        operation: IndexComponentOperation;
        multiplier?: number | null;
        percentage?: number | null;
        fixedValue?: number | null;
        sequence: number;
        configuration?: Record<string, unknown> | null;
        status: 'ACTIVE' | 'INACTIVE';
      }>;
    },
  ) => {
    const res = await apiClient.patch<ApiSuccessResponse<CourseIndexRuleItem>>(
      `/index-rules/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  activateRule: async (publicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseIndexRuleItem>>(
      `/index-rules/${publicId}/activate`,
    );
    return res.data.data;
  },

  deactivateRule: async (publicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseIndexRuleItem>>(
      `/index-rules/${publicId}/deactivate`,
    );
    return res.data.data;
  },

  previewRule: async (
    publicId: string,
    payload: {
      attemptCount: number;
      isBettermentExam: boolean;
      subjectMarks: Array<{
        subjectCode: string;
        subjectName: string;
        maximumMarks: number;
        obtainedMarks: number;
      }>;
      weightageClaims?: Array<{ claimCode: string; hasDocument: boolean }>;
    },
  ) => {
    const res = await apiClient.post<ApiSuccessResponse<IndexPreviewResponse>>(
      `/index-rules/${publicId}/preview`,
      payload,
    );
    return res.data.data;
  },

  generateThreeStepBatch: async (payload: {
    academicYearPublicId: string;
    coursePublicId?: string;
    collegePublicId?: string;
    normalizeOtherBoardsTo1200?: boolean;
    activityBonusMarks?: number;
    exServicemenBonusMarks?: number;
    locationBonusMarks?: number;
    deductionPerAttempt?: number;
    maximumAttemptDeduction?: number;
    excludeBetterment?: boolean;
  }) => {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        publicId: string;
        status: string;
        coursesProcessed?: number;
        totalCount: number;
        processedCount?: number;
        successCount: number;
        failedCount: number;
        reviewCount: number;
        failureSummary: string | null;
      }>
    >('/index-calculation/generate-batch', payload);
    return res.data.data;
  },
};
