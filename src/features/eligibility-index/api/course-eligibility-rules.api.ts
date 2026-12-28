import { apiClient } from '@/lib/api-client';
import { ApiSuccessResponse } from '@/types/api';

export type CourseEligibilityRuleStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE';

export type EligibilityConditionType =
  | 'QUALIFICATION'
  | 'BOARD'
  | 'STREAM'
  | 'SUBJECT_EXISTS'
  | 'SUBJECT_PASSED'
  | 'SUBJECT_MARK'
  | 'SUBJECT_PERCENTAGE'
  | 'TOTAL_MARK'
  | 'TOTAL_PERCENTAGE'
  | 'SUBJECT_COUNT'
  | 'SUBJECT_COMBINATION'
  | 'LANGUAGE'
  | 'CUSTOM';

export type EligibilityConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'GREATER_THAN'
  | 'GREATER_THAN_OR_EQUAL'
  | 'LESS_THAN'
  | 'LESS_THAN_OR_EQUAL'
  | 'IN'
  | 'NOT_IN'
  | 'EXISTS';

export interface ConditionTypeMetadataItem {
  type: EligibilityConditionType;
  label: string;
  description: string;
  supportedOperators: EligibilityConditionOperator[];
  requiresSubject: boolean;
  requiresExpectedValue: boolean;
}

export interface CustomTemplateItem {
  code: string;
  label: string;
  description: string;
  paramsSchema: string[];
}

export interface CourseEligibilityConditionItem {
  publicId?: string;
  conditionGroup: number;
  conditionType: EligibilityConditionType;
  operator: EligibilityConditionOperator;
  subjectPublicId?: string | null;
  subject?: { publicId: string; subjectCode: string; subjectName: string } | null;
  expectedValue?: string | null;
  configuration?: Record<string, unknown> | null;
  sequence: number;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface CourseEligibilityRuleItem {
  publicId: string;
  ruleName: string;
  description: string | null;
  version: number;
  status: CourseEligibilityRuleStatus;
  course?: { publicId: string; programmeCode: string; programmeName: string };
  conditions: CourseEligibilityConditionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface EligibleCourseMatch {
  courseId: number;
  coursePublicId: string;
  courseCode: string;
  courseName: string;
  programmeLevel: string;
  ruleName: string;
  matchedGroup: number;
  eligibilityStatus: 'ELIGIBLE';
}

export interface FindEligibleCoursesResponse {
  eligibleCourses: EligibleCourseMatch[];
  activeRulesEvaluated: number;
  checkedAt: string;
}

export const courseEligibilityRulesApi = {
  getConditionTypes: async () => {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        conditionTypes: ConditionTypeMetadataItem[];
        customTemplates: CustomTemplateItem[];
      }>
    >('/eligibility-rules/condition-types');
    return res.data.data;
  },

  listRules: async (params?: {
    coursePublicId?: string;
    status?: string;
  }) => {
    const res = await apiClient.get<ApiSuccessResponse<CourseEligibilityRuleItem[]>>(
      '/eligibility-rules',
      { params },
    );
    return res.data.data;
  },

  createRule: async (payload: {
    coursePublicId: string;
    ruleName: string;
    description?: string | null;
    conditions: Array<{
      conditionGroup: number;
      conditionType: EligibilityConditionType;
      operator: EligibilityConditionOperator;
      subjectPublicId?: string | null;
      expectedValue?: string | null;
      configuration?: Record<string, unknown> | null;
      sequence: number;
      status: 'ACTIVE' | 'INACTIVE';
    }>;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseEligibilityRuleItem>>(
      '/eligibility-rules',
      payload,
    );
    return res.data.data;
  },

  updateRule: async (
    publicId: string,
    payload: {
      ruleName?: string;
      description?: string | null;
      conditions?: Array<{
        conditionGroup: number;
        conditionType: EligibilityConditionType;
        operator: EligibilityConditionOperator;
        subjectPublicId?: string | null;
        expectedValue?: string | null;
        configuration?: Record<string, unknown> | null;
        sequence: number;
        status: 'ACTIVE' | 'INACTIVE';
      }>;
    },
  ) => {
    const res = await apiClient.patch<ApiSuccessResponse<CourseEligibilityRuleItem>>(
      `/eligibility-rules/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  activateRule: async (publicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseEligibilityRuleItem>>(
      `/eligibility-rules/${publicId}/activate`,
    );
    return res.data.data;
  },

  deactivateRule: async (publicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<CourseEligibilityRuleItem>>(
      `/eligibility-rules/${publicId}/deactivate`,
    );
    return res.data.data;
  },

  findEligibleCourses: async (payload: {
    applicationPublicId?: string;
    boardPublicId?: string;
    boardStreamPublicId?: string;
    qualification?: string;
    resultStatus?: string;
    subjectMarks?: Array<{ boardStreamSubjectPublicId: string; obtainedMarks: number }>;
    reservationClaims?: string[];
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<FindEligibleCoursesResponse>>(
      '/eligibility/find-courses',
      payload,
    );
    return res.data.data;
  },
};
