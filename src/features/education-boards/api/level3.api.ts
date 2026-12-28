import { apiClient } from '@/lib/api-client';
import type {
  ApiSuccessResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api';

export interface EducationBoardItem {
  publicId: string;
  boardCode: string;
  boardName: string;
  boardType: string;
  country: string;
  region: string | null;
  recognitionStatus: string;
  isRecognisedForAdmission: boolean;
  status: string;
  maximumSubjectCount: number;
  officialReference: string | null;
  schemeCount: number;
}

export interface ExaminationSchemeItem {
  publicId: string;
  schemeCode: string;
  schemeName: string;
  examinationType: string;
  examYearFrom: number;
  examYearTo: number | null;
  versionNumber: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED';
  approvalStatus: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  officialReference: string | null;
  board: { publicId: string; boardCode: string; boardName: string } | null;
}

export interface AcademicStreamItem {
  publicId: string;
  streamCode: string;
  streamName: string;
  broadGroup: string | null;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface AcademicSubjectItem {
  publicId: string;
  subjectCode: string;
  subjectName: string;
  subjectCategory: string;
  isLanguage: boolean;
  languageType: string | null;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface BoardStreamItem {
  publicId: string;
  boardStreamCode: string | null;
  boardStreamName: string | null;
  status: string;
  stream: { publicId: string; streamCode: string; streamName: string } | null;
  scheme: {
    publicId: string;
    schemeCode: string;
    schemeName: string;
    versionNumber: number;
    status: string;
    board: { publicId: string; boardCode: string; boardName: string } | null;
  } | null;
}

export interface BoardStreamSubjectItem {
  publicId: string;
  boardSubjectCode: string;
  boardSubjectName: string;
  subjectType: string;
  effectiveIsLanguage: boolean;
  effectiveLanguageType: string | null;
  marksStructureType: string;
  theoryMaxMarks: number | null;
  practicalMaxMarks: number | null;
  internalMaxMarks: number | null;
  totalMaxMarks: number;
  isCompulsory: boolean;
  isOptional: boolean;
  isVocational: boolean;
  status: string;
  subject: { publicId: string; subjectCode: string; subjectName: string } | null;
}

export interface PublicBoardItem {
  publicId: string;
  boardCode: string;
  boardName: string;
  boardType: string;
  maximumSubjectCount?: number;
}

export interface PublicSchemeItem {
  publicId: string;
  schemeCode: string;
  schemeName: string;
  examinationType: string;
  examYearFrom: number;
  examYearTo: number | null;
  versionNumber: number;
}

export interface PublicStreamItem {
  publicId: string;
  streamCode: string;
  streamName: string;
}

export interface PublicSubjectItem {
  publicId: string;
  boardSubjectCode: string;
  boardSubjectName: string;
  subjectCategory: string;
  subjectType: string;
  isLanguage: boolean;
  languageType: string | null;
  marksStructureType: string;
  theoryMaxMarks: number | null;
  practicalMaxMarks: number | null;
  internalMaxMarks: number | null;
  totalMaxMarks: number;
  isCompulsory: boolean;
  isOptional: boolean;
}

export const level3Api = {
  async listBoards(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<EducationBoardItem>> {
    const res = await apiClient.get<ApiSuccessResponse<EducationBoardItem[]>>('/education-boards', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async createBoard(payload: Record<string, unknown>): Promise<EducationBoardItem> {
    const res = await apiClient.post<ApiSuccessResponse<EducationBoardItem>>('/education-boards', payload);
    return res.data.data;
  },
  async updateBoard(publicId: string, payload: Record<string, unknown>): Promise<EducationBoardItem> {
    const res = await apiClient.patch<ApiSuccessResponse<EducationBoardItem>>(`/education-boards/${publicId}`, payload);
    return res.data.data;
  },
  async updateBoardStatus(publicId: string, status: string): Promise<EducationBoardItem> {
    const res = await apiClient.patch<ApiSuccessResponse<EducationBoardItem>>(`/education-boards/${publicId}/status`, { status });
    return res.data.data;
  },

  async listSchemes(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<ExaminationSchemeItem>> {
    const res = await apiClient.get<ApiSuccessResponse<ExaminationSchemeItem[]>>('/examination-schemes', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async createScheme(payload: Record<string, unknown>): Promise<ExaminationSchemeItem> {
    const res = await apiClient.post<ApiSuccessResponse<ExaminationSchemeItem>>('/examination-schemes', payload);
    return res.data.data;
  },
  async transitionScheme(publicId: string, action: 'submit' | 'approve' | 'activate' | 'retire'): Promise<ExaminationSchemeItem> {
    const res = await apiClient.post<ApiSuccessResponse<ExaminationSchemeItem>>(`/examination-schemes/${publicId}/${action}`);
    return res.data.data;
  },

  async listStreams(): Promise<AcademicStreamItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<AcademicStreamItem[]>>('/academic-streams');
    return res.data.data;
  },
  async createStream(payload: Record<string, unknown>): Promise<AcademicStreamItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicStreamItem>>('/academic-streams', payload);
    return res.data.data;
  },
  async updateStreamStatus(publicId: string, isActive: boolean): Promise<AcademicStreamItem> {
    const res = await apiClient.patch<ApiSuccessResponse<AcademicStreamItem>>(`/academic-streams/${publicId}/status`, { isActive });
    return res.data.data;
  },

  async listSubjects(params: Record<string, string | number | undefined>): Promise<PaginatedResponse<AcademicSubjectItem>> {
    const res = await apiClient.get<ApiSuccessResponse<AcademicSubjectItem[]>>('/academic-subjects', { params });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta };
  },
  async createSubject(payload: Record<string, unknown>): Promise<AcademicSubjectItem> {
    const res = await apiClient.post<ApiSuccessResponse<AcademicSubjectItem>>('/academic-subjects', payload);
    return res.data.data;
  },
  async updateSubjectStatus(publicId: string, isActive: boolean): Promise<AcademicSubjectItem> {
    const res = await apiClient.patch<ApiSuccessResponse<AcademicSubjectItem>>(`/academic-subjects/${publicId}/status`, { isActive });
    return res.data.data;
  },

  async listBoardStreams(params?: { boardPublicId?: string; schemePublicId?: string }): Promise<BoardStreamItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<BoardStreamItem[]>>('/board-streams', {
      params,
    });
    return res.data.data;
  },
  async createBoardStream(payload: Record<string, unknown>): Promise<BoardStreamItem> {
    const res = await apiClient.post<ApiSuccessResponse<BoardStreamItem>>('/board-streams', payload);
    return res.data.data;
  },

  async listBoardStreamSubjects(boardStreamPublicId: string): Promise<BoardStreamSubjectItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<BoardStreamSubjectItem[]>>(
      `/board-streams/${boardStreamPublicId}/subjects`,
    );
    return res.data.data;
  },
  async createBoardStreamSubject(payload: Record<string, unknown>): Promise<BoardStreamSubjectItem> {
    const res = await apiClient.post<ApiSuccessResponse<BoardStreamSubjectItem>>('/board-stream-subjects', payload);
    return res.data.data;
  },
  async updateBoardStreamSubject(publicId: string, payload: Record<string, unknown>): Promise<BoardStreamSubjectItem> {
    const res = await apiClient.patch<ApiSuccessResponse<BoardStreamSubjectItem>>(
      `/board-stream-subjects/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  // Public Student-Facing Preview APIs
  async getPublicBoards(): Promise<PublicBoardItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicBoardItem[]>>('/public-admission-config/boards');
    return res.data.data;
  },
  async getPublicSchemes(boardPublicId: string, examYear?: number): Promise<PublicSchemeItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicSchemeItem[]>>(
      `/public-admission-config/boards/${boardPublicId}/schemes`,
      { params: examYear ? { examYear } : undefined },
    );
    return res.data.data;
  },
  async getPublicStreamsByBoard(boardPublicId: string): Promise<PublicStreamItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicStreamItem[]>>(
      `/public-admission-config/boards/${boardPublicId}/streams`,
    );
    return res.data.data;
  },
  async getPublicStreams(schemePublicId: string): Promise<PublicStreamItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicStreamItem[]>>(
      `/public-admission-config/schemes/${schemePublicId}/streams`,
    );
    return res.data.data;
  },
  async getPublicSubjects(boardStreamPublicId: string): Promise<PublicSubjectItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicSubjectItem[]>>(
      `/public-admission-config/board-streams/${boardStreamPublicId}/subjects`,
    );
    return res.data.data;
  },
};
