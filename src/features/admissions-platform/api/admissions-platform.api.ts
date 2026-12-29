import { apiClient } from '@/lib/api-client';
import { ApiSuccessResponse } from '@/types/api';

export interface AdmissionTypeItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  displayOrder: number;
  enabledModules: string[] | null;
  isActive: boolean;
  isSystemDefined: boolean;
}

export interface ProgrammeStructureItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  durationValue: number;
  durationUnit: 'YEARS' | 'SEMESTERS' | 'MONTHS';
  levelOrAward: string | null;
  isActive: boolean;
}

export interface AdmissionCycleItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  status: string;
  applicationStartsAt: string | null;
  applicationEndsAt: string | null;
  admissionType?: AdmissionTypeItem;
  academicYear?: { publicId: string; code: string; name: string };
}

export interface QualificationTypeItem {
  publicId: string;
  code: string;
  name: string;
  level: string;
  resultFormat: string;
  description: string | null;
  isActive: boolean;
}

export interface StreamRankingPolicyItem {
  publicId: string;
  policyCode: string;
  name: string;
  description: string | null;
  version: number;
  status: string;
  rankingScoreSource: string;
  rankingGrouping: string;
  applyWeightage: boolean;
  applyAttemptDeduction: boolean;
  precisionScale: number;
  roundingMode: string;
  tieBreakSequence: string[] | null;
  admissionType?: AdmissionTypeItem;
  admissionCycle?: AdmissionCycleItem | null;
}

export interface UserAdmissionContextResponse {
  isGlobalScope: boolean;
  admissionTypes: AdmissionTypeItem[];
  admissionCycles: AdmissionCycleItem[];
}

export const admissionsPlatformApi = {
  getContext: async () => {
    const res = await apiClient.get<ApiSuccessResponse<UserAdmissionContextResponse>>(
      '/admission-context',
    );
    return res.data.data;
  },

  listAdmissionTypes: async () => {
    const res = await apiClient.get<ApiSuccessResponse<AdmissionTypeItem[]>>('/admission-types');
    return res.data.data;
  },

  createAdmissionType: async (payload: {
    code: string;
    name: string;
    description?: string;
    displayOrder?: number;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionTypeItem>>(
      '/admission-types',
      payload,
    );
    return res.data.data;
  },

  listProgrammeStructures: async () => {
    const res = await apiClient.get<ApiSuccessResponse<ProgrammeStructureItem[]>>(
      '/programme-structures',
    );
    return res.data.data;
  },

  createProgrammeStructure: async (payload: {
    code: string;
    name: string;
    description?: string;
    durationValue: number;
    durationUnit: 'YEARS' | 'SEMESTERS' | 'MONTHS';
    levelOrAward?: string;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<ProgrammeStructureItem>>(
      '/programme-structures',
      payload,
    );
    return res.data.data;
  },

  listAdmissionCycles: async (admissionTypePublicId?: string) => {
    const res = await apiClient.get<ApiSuccessResponse<AdmissionCycleItem[]>>(
      '/admission-cycles',
      { params: admissionTypePublicId ? { admissionTypePublicId } : undefined },
    );
    return res.data.data;
  },

  createAdmissionCycle: async (payload: {
    admissionTypePublicId: string;
    academicYearPublicId: string;
    code: string;
    name: string;
    description?: string;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<AdmissionCycleItem>>(
      '/admission-cycles',
      payload,
    );
    return res.data.data;
  },

  updateCycleStatus: async (publicId: string, status: string) => {
    const res = await apiClient.patch<ApiSuccessResponse<AdmissionCycleItem>>(
      `/admission-cycles/${publicId}/status`,
      { status },
    );
    return res.data.data;
  },

  listQualificationTypes: async () => {
    const res = await apiClient.get<ApiSuccessResponse<QualificationTypeItem[]>>(
      '/qualification-types',
    );
    return res.data.data;
  },

  createQualificationType: async (payload: {
    code: string;
    name: string;
    level: string;
    resultFormat: string;
    description?: string;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<QualificationTypeItem>>(
      '/qualification-types',
      payload,
    );
    return res.data.data;
  },

  listRankingPolicies: async (admissionTypePublicId?: string) => {
    const res = await apiClient.get<ApiSuccessResponse<StreamRankingPolicyItem[]>>(
      '/ranking-policies',
      { params: admissionTypePublicId ? { admissionTypePublicId } : undefined },
    );
    return res.data.data;
  },

  createRankingPolicy: async (payload: {
    admissionTypePublicId: string;
    admissionCyclePublicId?: string | null;
    policyCode: string;
    name: string;
    description?: string;
    rankingScoreSource: string;
    rankingGrouping: string;
    applyWeightage?: boolean;
    applyAttemptDeduction?: boolean;
  }) => {
    const res = await apiClient.post<ApiSuccessResponse<StreamRankingPolicyItem>>(
      '/ranking-policies',
      payload,
    );
    return res.data.data;
  },

  publishRankingPolicy: async (publicId: string) => {
    const res = await apiClient.post<ApiSuccessResponse<StreamRankingPolicyItem>>(
      `/ranking-policies/${publicId}/publish`,
    );
    return res.data.data;
  },
};
