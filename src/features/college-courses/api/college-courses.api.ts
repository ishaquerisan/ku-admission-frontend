import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export interface AffiliationItem {
  publicId: string;
  authority: string;
  referenceNumber: string;
  approvalDate: string;
  validFrom: string;
  validTo: string;
  documentReference: string | null;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  verifiedAt: string | null;
  remarks: string | null;
  college: { publicId: string; collegeCode: string; name: string } | null;
  course: { publicId: string; programmeCode: string; programmeName: string } | null;
}

export interface CollegeCourseOfferingItem {
  publicId: string;
  offeringStatus: 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED' | 'PENDING_APPROVAL';
  capParticipation: boolean;
  isSelfFinancing?: boolean;
  sanctionedSeats?: number | null;
  affiliationRequired: boolean;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  remarks: string | null;
  college: { publicId: string; collegeCode: string; name: string; district: string } | null;
  course: { publicId: string; programmeCode: string; programmeName: string; programmeLevel: string } | null;
  academicYear: { publicId: string; code: string; name: string; status: string } | null;
  affiliation: {
    publicId: string;
    referenceNumber: string;
    validFrom: string;
    validTo: string;
    verificationStatus: string;
  } | null;
}

export interface CourseIntakeItem {
  publicId: string;
  sanctionedIntake: number;
  approvedAdditionalIntake: number;
  effectiveTotalIntake: number;
  approvalReference: string | null;
  approvalDate: string | null;
  additionalIntakeReference: string | null;
  status: 'DRAFT' | 'SUBMITTED' | 'VERIFIED' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'SUPERSEDED';
  versionNumber: number;
  verifiedAt: string | null;
  approvedAt: string | null;
  remarks: string | null;
  offering: {
    publicId: string;
    academicYear: { publicId: string; code: string; name: string } | null;
    college: { publicId: string; collegeCode: string; name: string } | null;
    course: { publicId: string; programmeCode: string; programmeName: string } | null;
  } | null;
}

export const affiliationsApi = {
  async list(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<AffiliationItem>> {
    const res = await apiClient.get<ApiSuccessResponse<AffiliationItem[]>>('/affiliations', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async create(payload: Record<string, unknown>): Promise<AffiliationItem> {
    const res = await apiClient.post<ApiSuccessResponse<AffiliationItem>>('/affiliations', payload);
    return res.data.data;
  },
  async verify(publicId: string, payload: { verificationStatus: string; remarks?: string }): Promise<AffiliationItem> {
    const res = await apiClient.post<ApiSuccessResponse<AffiliationItem>>(`/affiliations/${publicId}/verify`, payload);
    return res.data.data;
  },
};

export const collegeCoursesApi = {
  async listOfferings(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<CollegeCourseOfferingItem>> {
    const res = await apiClient.get<ApiSuccessResponse<CollegeCourseOfferingItem[]>>('/college-course-offerings', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async createOffering(payload: Record<string, unknown>): Promise<CollegeCourseOfferingItem> {
    const res = await apiClient.post<ApiSuccessResponse<CollegeCourseOfferingItem>>('/college-course-offerings', payload);
    return res.data.data;
  },
  async updateOffering(publicId: string, payload: Record<string, unknown>): Promise<CollegeCourseOfferingItem> {
    const res = await apiClient.patch<ApiSuccessResponse<CollegeCourseOfferingItem>>(`/college-course-offerings/${publicId}`, payload);
    return res.data.data;
  },
};

export const courseIntakesApi = {
  async list(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<CourseIntakeItem>> {
    const res = await apiClient.get<ApiSuccessResponse<CourseIntakeItem[]>>('/course-intakes', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async create(payload: Record<string, unknown>): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>('/course-intakes', payload);
    return res.data.data;
  },
  async submit(publicId: string): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>(`/course-intakes/${publicId}/submit`);
    return res.data.data;
  },
  async verify(publicId: string, payload: { remarks?: string }): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>(`/course-intakes/${publicId}/verify`, payload);
    return res.data.data;
  },
  async approve(publicId: string, payload: { approvalReference?: string; approvalDate?: string; remarks?: string }): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>(`/course-intakes/${publicId}/approve`, payload);
    return res.data.data;
  },
  async reject(publicId: string, payload: { remarks?: string }): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>(`/course-intakes/${publicId}/reject`, payload);
    return res.data.data;
  },
  async amend(publicId: string, payload: Record<string, unknown>): Promise<CourseIntakeItem> {
    const res = await apiClient.post<ApiSuccessResponse<CourseIntakeItem>>(`/course-intakes/${publicId}/amend`, payload);
    return res.data.data;
  },
};
