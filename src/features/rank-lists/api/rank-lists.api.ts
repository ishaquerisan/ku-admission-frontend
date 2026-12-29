import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface RankPolicyCategoryItem {
  publicId: string;
  listCode: string;
  listName: string;
  listType: string;
  requireVerifiedClaim: boolean;
  displayOrder: number;
  category?: { publicId: string; code: string; name: string };
}

export interface RankTieBreakRuleItem {
  publicId: string;
  sequence: number;
  fieldCode: string;
  sortDirection: 'DESC' | 'ASC';
  nullHandling: string;
}

export interface RankPolicyVersionItem {
  publicId: string;
  versionNumber: number;
  rankingScope: string;
  includeReservedInGeneral: boolean;
  requirePublishedSeatMatrix: boolean;
  allowProvisionalClaims: boolean;
  finalTiePolicy: string;
  allowStudentSelfView: boolean;
  showScoreInPublicList: boolean;
  sourceReference: string | null;
  status: string;
  policySet?: { publicId: string; code: string; name: string };
  categories?: RankPolicyCategoryItem[];
  tieBreakRules?: RankTieBreakRuleItem[];
}

export interface RankPolicySetItem {
  publicId: string;
  code: string;
  name: string;
  description: string | null;
  versions?: RankPolicyVersionItem[];
}

export interface RankListBatchItem {
  publicId: string;
  batchNumber: string;
  generationMode: 'PREVIEW' | 'OFFICIAL';
  status: string;
  totalListsGenerated: number;
  totalEntriesRanked: number;
  totalExclusions: number;
  validationReport: Record<string, unknown> | null;
  errorSummary: string | null;
  createdAt: string;
}

export interface RankListSummaryItem {
  publicId: string;
  rankListCode: string;
  rankListName: string;
  rankListType: string;
  rankingScope: string;
  candidateCount: number;
  seatMatrixSeats: number | null;
  status: string;
  publishedAt: string | null;
  course?: { publicId: string; programmeCode: string; programmeName: string };
  college?: { publicId: string; collegeCode: string; name: string } | null;
  category?: { publicId: string; code: string; name: string } | null;
}

export interface RankListEntryItem {
  publicId: string;
  rankPosition: number;
  finalIndexSnapshot: string;
  eligibilitySnapshot: string;
  isTie: boolean;
  tieGroupNumber: number | null;
  entryStatus: string;
  tieBreakSnapshot: Record<string, unknown> | null;
  categoryClaimSnapshot: Record<string, unknown> | null;
  application?: {
    publicId: string;
    applicationNumber: string;
    studentProfile?: { fullName: string };
  };
}

export interface RankListDetailItem extends RankListSummaryItem {
  entries?: RankListEntryItem[];
}

export interface StudentMyRankListItem {
  rankListPublicId: string;
  rankListCode: string;
  rankListName: string;
  rankListType: string;
  category: string;
  course: { publicId: string; programmeCode: string; programmeName: string } | null;
  college?: { publicId: string; collegeCode: string; name: string } | null;
  appliedColleges?: Array<{
    publicId: string;
    collegeCode: string;
    name: string;
    district?: string;
    priorityOrder?: number;
  }>;
  cycle: { code: string; name: string } | null;
  applicationNumber: string;
  rankPosition: number;
  finalIndex: number;
  isTie: boolean;
  entryStatus: string;
  publishedAt: string | null;
  disclaimer: string;
}

export const rankListsApi = {
  async listPolicySets() {
    const res = await apiClient.get<ApiSuccessResponse<RankPolicySetItem[]>>(
      '/rank-list-policies',
    );
    return res.data.data;
  },

  async createPolicySet(payload: { code: string; name: string; description?: string }) {
    const res = await apiClient.post<ApiSuccessResponse<RankPolicySetItem>>(
      '/rank-list-policies',
      payload,
    );
    return res.data.data;
  },

  async createPolicyVersion(setPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policies/${setPublicId}/versions`,
      {},
    );
    return res.data.data;
  },

  async getPolicyVersion(publicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policy-versions/${publicId}`,
    );
    return res.data.data;
  },

  async updatePolicyVersion(
    publicId: string,
    payload: Partial<{
      rankingScope: string;
      finalTiePolicy: string;
      includeReservedInGeneral: boolean;
      requirePublishedSeatMatrix: boolean;
      allowProvisionalClaims: boolean;
    }>,
  ) {
    const res = await apiClient.patch<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policy-versions/${publicId}`,
      payload,
    );
    return res.data.data;
  },

  async submitPolicyVersion(publicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policy-versions/${publicId}/submit`,
      {},
    );
    return res.data.data;
  },

  async approvePolicyVersion(publicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policy-versions/${publicId}/approve`,
      {},
    );
    return res.data.data;
  },

  async publishPolicyVersion(publicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankPolicyVersionItem>>(
      `/rank-list-policy-versions/${publicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async listBatches(cyclePublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<RankListBatchItem[]>>(
      `/admission-cycles/${cyclePublicId}/rank-lists/batches`,
    );
    return res.data.data;
  },

  async generatePreview(cyclePublicId: string, policyVersionPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/admission-cycles/${cyclePublicId}/rank-lists/preview`,
      { policyVersionPublicId },
    );
    return res.data.data;
  },

  async generateOfficial(cyclePublicId: string, policyVersionPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/admission-cycles/${cyclePublicId}/rank-lists/batches`,
      { policyVersionPublicId, generationMode: 'OFFICIAL' },
    );
    return res.data.data;
  },

  async submitBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/rank-list-batches/${batchPublicId}/submit`,
      {},
    );
    return res.data.data;
  },

  async approveBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/rank-list-batches/${batchPublicId}/approve`,
      {},
    );
    return res.data.data;
  },

  async rejectBatch(batchPublicId: string, remarks?: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/rank-list-batches/${batchPublicId}/reject`,
      { remarks },
    );
    return res.data.data;
  },

  async publishBatch(batchPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<RankListBatchItem>>(
      `/rank-list-batches/${batchPublicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async listRankLists(params?: {
    cyclePublicId?: string;
    collegePublicId?: string;
    coursePublicId?: string;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<RankListSummaryItem[]>>(
      '/rank-lists',
      { params },
    );
    return res.data.data;
  },

  async getRankList(rankListPublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<RankListDetailItem>>(
      `/rank-lists/${rankListPublicId}`,
    );
    return res.data.data;
  },

  async getStudentMyRankLists(): Promise<StudentMyRankListItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<StudentMyRankListItem[]>>(
      '/student/my-rank-lists',
    );
    return res.data.data;
  },

  async downloadCsv(rankListPublicId: string, fileName: string) {
    const res = await apiClient.get<Blob>(`/rank-lists/${rankListPublicId}/export`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  },
};
