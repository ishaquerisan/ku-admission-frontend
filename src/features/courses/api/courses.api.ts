import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';
import type { LookupItem } from '@/features/colleges/api/colleges.api';

export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type ProgrammeLevel = 'UG' | 'PG' | 'INTEGRATED' | 'DIPLOMA';

export interface CourseItem {
  publicId: string;
  programmeCode: string;
  programmeName: string;
  shortName: string | null;
  programmeLevel: ProgrammeLevel;
  programmeCategory: { publicId: string; code: string; name: string } | null;
  facultyGroup: string | null;
  durationYears: number;
  durationSemesters: number;
  awardTitle: string | null;
  description: string | null;
  defaultCapParticipation: boolean;
  admissionRouteType: string;
  eligibilityProfileRequired: boolean;
  subjectSpecificIndexRequired: boolean;
  isLanguageProgramme: boolean;
  isProfessionalProgramme: boolean;
  officialReference: string | null;
  status: CourseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EligibilityProfile {
  publicId: string;
  qualifyingExamGroup: string;
  acceptedBoardGroup: string | null;
  acceptedStreamGroup: string | null;
  mandatorySubjectsEnabled: boolean;
  minimumAggregateEnabled: boolean;
  minimumAggregateValue: number | null;
  officialReference: string | null;
  remarks: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED';
  versionNumber: number;
  updatedAt: string;
}

export const coursesApi = {
  async listCategories(): Promise<LookupItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<LookupItem[]>>('/programme-categories');
    return res.data.data;
  },
  async createCategory(payload: { code: string; name: string; description?: string }): Promise<LookupItem> {
    const res = await apiClient.post<ApiSuccessResponse<LookupItem>>('/programme-categories', payload);
    return res.data.data;
  },
  async updateCategory(publicId: string, payload: { name?: string; description?: string; isActive?: boolean }): Promise<LookupItem> {
    const res = await apiClient.patch<ApiSuccessResponse<LookupItem>>(`/programme-categories/${publicId}`, payload);
    return res.data.data;
  },
  async list(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<CourseItem>> {
    const res = await apiClient.get<ApiSuccessResponse<CourseItem[]>>('/courses', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async getById(publicId: string): Promise<CourseItem> {
    const res = await apiClient.get<ApiSuccessResponse<CourseItem>>(`/courses/${publicId}`);
    return res.data.data;
  },
  async create(payload: Record<string, unknown>): Promise<CourseItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseItem>>('/courses', payload);
    return res.data.data;
  },
  async update(publicId: string, payload: Record<string, unknown>): Promise<CourseItem> {
    const res = await apiClient.patch<ApiSuccessResponse<CourseItem>>(`/courses/${publicId}`, payload);
    return res.data.data;
  },
  async updateStatus(publicId: string, status: CourseStatus): Promise<CourseItem> {
    const res = await apiClient.patch<ApiSuccessResponse<CourseItem>>(`/courses/${publicId}/status`, { status });
    return res.data.data;
  },
  async getEligibilityProfile(publicId: string): Promise<EligibilityProfile | null> {
    const res = await apiClient.get<ApiSuccessResponse<EligibilityProfile | null>>(`/courses/${publicId}/eligibility-profile`);
    return res.data.data;
  },
  async upsertEligibilityProfile(publicId: string, payload: Record<string, unknown>): Promise<EligibilityProfile> {
    const res = await apiClient.put<ApiSuccessResponse<EligibilityProfile>>(`/courses/${publicId}/eligibility-profile`, payload);
    return res.data.data;
  },
};
