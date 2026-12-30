import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';

export interface AllotmentRoundItem {
  publicId: string;
  roundNumber: number;
  roundCode: string;
  roundName: string;
  roundType: string;
  allowPreferenceEdit: boolean;
  allowUpgrades: boolean;
  enableVacancyConversion: boolean;
  status: string;
}

export interface AllotmentPhaseItem {
  iteration: number;
  phaseCode: string;
  allocationsMade: number;
  upgradesMade: number;
  seatsReleased: number;
}

export interface AllotmentRunItem {
  publicId: string;
  runNumber: string;
  runMode: 'TRIAL' | 'OFFICIAL';
  status: string;
  iterationsExecuted: number;
  totalCandidates: number;
  allottedCount: number;
  upgradedCount: number;
  unallottedCount: number;
  totalSeats: number;
  vacantSeats: number;
  errorSummary: string | null;
  inputSnapshot?: {
    publishedMatricesCount?: number;
    publishedRankListsCount?: number;
    rankListBatchPublicId?: string | null;
    rankListBatchNumber?: string | null;
    vacancySeatMatrixSource?: string;
  } | null;
  poolSummarySnapshot: Array<{
    poolKey: string;
    courseOfferingId: number;
    poolCode: string;
    categoryCode: string;
    seatType: string;
    capacity: number;
    consumed: number;
    vacant: number;
  }> | null;
  phases?: AllotmentPhaseItem[];
  round?: AllotmentRoundItem;
  createdAt: string;
}

export interface AllotmentResultRow {
  publicId: string;
  poolCode: string | null;
  categoryCode: string | null;
  seatType: string | null;
  allottedPriority: number | null;
  rankUsed: number | null;
  rankListTypeUsed: string | null;
  allotmentPhase: string | null;
  iteration: number | null;
  resultStatus: 'ALLOTTED' | 'UPGRADED' | 'RETAINED' | 'UNALLOTTED';
  previousSeatReleased: boolean;
  decisionTrace: Record<string, unknown> | null;
  application?: {
    publicId: string;
    applicationNumber: string;
    studentProfile?: { fullName: string };
  };
  offering?: {
    publicId: string;
    collegeCourse?: {
      college?: { collegeCode: string; name: string };
      course?: { programmeCode: string; programmeName: string };
    };
  } | null;
}

export interface VacancySeatMatrixPool {
  poolCode: string;
  poolName: string;
  categoryCode: string;
  seatType: 'REGULAR' | 'ADDITIONAL';
  totalSeats: number;
  occupiedSeats: number;
  vacantSeats: number;
}

export interface VacancySeatMatrixItem {
  seatMatrixPublicId: string;
  collegeCode: string;
  collegeName: string;
  courseCode: string;
  courseName: string;
  sanctionedIntake: number;
  regularTotal: number;
  additionalTotal: number;
  grandTotal: number;
  occupiedTotal: number;
  vacantTotal: number;
  pools: VacancySeatMatrixPool[];
}

export interface VacancySeatMatrixResponse {
  source: string;
  mode: string;
  note: string;
  totalOfferings: number;
  totalSeats: number;
  permanentlyJoinedSeats: number;
  temporarilyJoinedSeats: number;
  totalVacantSeats: number;
  totalRegularSeats: number;
  totalAdditionalSeats: number;
  items: VacancySeatMatrixItem[];
}

export interface ExecuteAllotmentRunPayload {
  policyVersionPublicId?: string;
  rankListBatchPublicId?: string;
  useCurrentSeatMatrixAsVacancy?: boolean;
}

export interface StudentMyAllotmentItem {
  publicId: string;
  roundNumber?: number | null;
  roundCode: string | null;
  roundName: string | null;
  roundType?: string | null;
  isTrial?: boolean;
  isCancelledForNonJoining?: boolean;
  canApplyReconsider?: boolean;
  applicationNumber: string | null;
  collegeName: string | null;
  courseName: string | null;
  allottedPriority: number | null;
  categoryCode: string | null;
  seatType: string | null;
  rankUsed: number | null;
  status: string;
  isCurrent: boolean;
  allottedAt: string | null;
}

export const allotmentApi = {
  async listRounds(cyclePublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<AllotmentRoundItem[]>>(
      `/admission-cycles/${cyclePublicId}/allotment-rounds`,
    );
    return res.data.data;
  },

  async getVacancySeatMatrix(cyclePublicId: string) {
    const res = await apiClient.get<ApiSuccessResponse<VacancySeatMatrixResponse>>(
      `/admission-cycles/${cyclePublicId}/allotment/vacancy-seat-matrix`,
    );
    return res.data.data;
  },

  async createRound(
    cyclePublicId: string,
    payload: {
      roundNumber: number;
      roundCode: string;
      roundName: string;
      roundType: string;
      allowUpgrades?: boolean;
      enableVacancyConversion?: boolean;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRoundItem>>(
      `/admission-cycles/${cyclePublicId}/allotment-rounds`,
      payload,
    );
    return res.data.data;
  },

  async runTrial(roundPublicId: string, payload?: ExecuteAllotmentRunPayload) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRunItem>>(
      `/allotment-rounds/${roundPublicId}/trial-runs`,
      payload ?? {},
    );
    return res.data.data;
  },

  async runOfficial(roundPublicId: string, payload?: ExecuteAllotmentRunPayload) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRunItem>>(
      `/allotment-rounds/${roundPublicId}/runs`,
      payload ?? {},
    );
    return res.data.data;
  },

  async listRuns(cyclePublicId?: string) {
    const res = await apiClient.get<ApiSuccessResponse<AllotmentRunItem[]>>(
      '/allotment-runs',
      { params: cyclePublicId ? { cyclePublicId } : undefined },
    );
    return res.data.data;
  },

  async getRunResults(runPublicId: string) {
    const res = await apiClient.get<
      ApiSuccessResponse<{ run: AllotmentRunItem; results: AllotmentResultRow[] }>
    >(`/allotment-runs/${runPublicId}/results`);
    return res.data.data;
  },

  async submitRun(runPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRunItem>>(
      `/allotment-runs/${runPublicId}/submit`,
      {},
    );
    return res.data.data;
  },

  async approveRun(runPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRunItem>>(
      `/allotment-runs/${runPublicId}/approve`,
      {},
    );
    return res.data.data;
  },

  async publishRun(runPublicId: string) {
    const res = await apiClient.post<ApiSuccessResponse<AllotmentRunItem>>(
      `/allotment-runs/${runPublicId}/publish`,
      {},
    );
    return res.data.data;
  },

  async getStudentMyAllotments(): Promise<StudentMyAllotmentItem[]> {
    const res = await apiClient.get<ApiSuccessResponse<StudentMyAllotmentItem[]>>(
      '/student/my-allotments',
    );
    return res.data.data;
  },
};
