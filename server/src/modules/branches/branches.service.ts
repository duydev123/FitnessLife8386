import type { AuthUser } from '../../types/auth.types.js';
import { BRANCH_SCOPED_ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { branchesRepository } from './branches.repository.js';
import type { BranchSummary } from './branches.types.js';

export const branchesService = {
  async listBranches(
    user: AuthUser,
    query: { status?: string | undefined },
  ): Promise<BranchSummary[]> {
    const scopedBranchId = BRANCH_SCOPED_ROLES.includes(user.role) ? user.branchId : undefined;
    if (BRANCH_SCOPED_ROLES.includes(user.role) && !scopedBranchId) {
      throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required for this role');
    }

    return branchesRepository.findAll({
      branchId: scopedBranchId,
      status: query.status,
    });
  },

  async getBranchById(branchId: string): Promise<BranchSummary> {
    const branch = await branchesRepository.findById(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Chi nhánh ${branchId} không tồn tại`);
    }
    return branch;
  },
};

