import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { branchesRepository } from './branches.repository.js';
import type {
  BranchServicesQuery,
  ExpiringMembersQuery,
  InactiveMembersQuery,
  OperationsSummaryQuery,
  TrainersPerformanceQuery,
  UpdateBranchServiceBody,
} from './branches.schema.js';
import type {
  BranchDto,
  BranchOperationsSummaryDto,
  BranchServiceItemDto,
  MemberCareListResponseDto,
  TrainerPerformanceRowDto,
  TrainerWorkHistoryItemDto,
} from './branches.types.js';

function resolveBranchId(user: AuthUser, queryBranchId?: string): string {
  if (user.role === ROLES.HEADQUARTERS) {
    if (!queryBranchId) {
      throw new AppError(400, 'BRANCH_ID_REQUIRED', 'branchId is required for headquarters');
    }
    return queryBranchId;
  }
  if (!user.branchId) {
    throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required');
  }
  return user.branchId;
}

export const branchesService = {
  async getOperationsSummary(
    user: AuthUser,
    query: OperationsSummaryQuery,
  ): Promise<BranchOperationsSummaryDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const summary = await branchesRepository.getOperationsSummary({
      branchId,
      expiringDays: query.expiringDays,
      inactiveDays: query.inactiveDays,
    });
    if (!summary) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }
    return summary;
  },

  async listExpiringMembers(
    user: AuthUser,
    query: ExpiringMembersQuery,
  ): Promise<MemberCareListResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const { items, total } = await branchesRepository.listExpiringMembers({
      branchId,
      search: query.search,
      days: query.days,
      page: query.page,
      pageSize: query.pageSize,
    });
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async listInactiveMembers(
    user: AuthUser,
    query: InactiveMembersQuery,
  ): Promise<MemberCareListResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const { items, total } = await branchesRepository.listInactiveMembers({
      branchId,
      search: query.search,
      inactiveDays: query.inactiveDays,
      page: query.page,
      pageSize: query.pageSize,
    });
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async listBranchServices(
    user: AuthUser,
    query: BranchServicesQuery,
  ): Promise<BranchServiceItemDto[]> {
    const branchId = resolveBranchId(user, query.branchId);
    return branchesRepository.listBranchServices(branchId);
  },

  async updateBranchServiceStatus(
    user: AuthUser,
    packageId: string,
    body: UpdateBranchServiceBody,
  ): Promise<{ branchId: string; packageId: string; status: string }> {
    const branchId = resolveBranchId(user, body.branchId);
    await branchesRepository.updateBranchServiceStatus(branchId, packageId, body.status);
    return { branchId, packageId, status: body.status };
  },

  async listTrainersPerformance(
    user: AuthUser,
    query: TrainersPerformanceQuery,
  ): Promise<TrainerPerformanceRowDto[]> {
    const branchId = resolveBranchId(user, query.branchId);
    const now = new Date();
    const month = query.month ?? now.getMonth() + 1;
    const year = query.year ?? now.getFullYear();
    return branchesRepository.listTrainersPerformance({ branchId, month, year });
  },

  async listTrainerWorkHistory(user: AuthUser, staffId: string): Promise<TrainerWorkHistoryItemDto[]> {
    const history = await branchesRepository.listTrainerWorkHistory(staffId);
    if (
      user.role !== ROLES.HEADQUARTERS &&
      user.branchId &&
      history.length > 0 &&
      !history.some((item) => item.branchId === user.branchId)
    ) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Bạn không có quyền xem lịch sử công tác của HLV chi nhánh khác');
    }
    return history;
  },

  async listBranches(): Promise<BranchDto[]> {
    return branchesRepository.listBranches();
  },

  async getBranchById(branchId: string): Promise<BranchDto> {
    const branch = await branchesRepository.getBranchById(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }
    return branch;
  },
};
