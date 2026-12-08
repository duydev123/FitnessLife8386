import type { AuthUser } from '../../types/auth.types.js';
import { BRANCH_SCOPED_ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { reportsRepository } from './reports.repository.js';
import type {
  BranchOverviewReport,
  HqOverviewReport,
  MonthlyCheckinStat,
  MonthlyRevenueStat,
  RefreshMvResult,
} from './reports.types.js';

export const reportsService = {
  async getMonthlyCheckins(
    user: AuthUser,
    query: {
      branchId?: string | undefined;
      fromMonth?: string | undefined;
      toMonth?: string | undefined;
    },
  ): Promise<MonthlyCheckinStat[]> {
    const scopedBranchId = BRANCH_SCOPED_ROLES.includes(user.role)
      ? user.branchId
      : query.branchId;

    return reportsRepository.getMonthlyCheckins({
      branchId: scopedBranchId,
      fromMonth: query.fromMonth,
      toMonth: query.toMonth,
    });
  },

  async getMonthlyRevenue(
    user: AuthUser,
    query: {
      branchId?: string | undefined;
      fromMonth?: string | undefined;
      toMonth?: string | undefined;
      kenhLap?: string | undefined;
    },
  ): Promise<MonthlyRevenueStat[]> {
    const scopedBranchId = BRANCH_SCOPED_ROLES.includes(user.role)
      ? user.branchId
      : query.branchId;

    return reportsRepository.getMonthlyRevenue({
      branchId: scopedBranchId,
      fromMonth: query.fromMonth,
      toMonth: query.toMonth,
      kenhLap: query.kenhLap,
    });
  },

  async getBranchOverview(branchId: string): Promise<BranchOverviewReport> {
    const overview = await reportsRepository.getBranchOverview(branchId);
    if (!overview) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Chi nhánh ${branchId} không tồn tại`);
    }
    return overview;
  },

  async getHqOverview(): Promise<HqOverviewReport> {
    return reportsRepository.getHqOverview();
  },

  async refreshMaterializedViews(): Promise<RefreshMvResult> {
    const start = Date.now();
    try {
      await reportsRepository.refreshMaterializedViews();
    } catch (err) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === '42501') {
        throw new AppError(
          403,
          'MV_REFRESH_FORBIDDEN',
          'Database runtime role lacks ownership privileges to refresh materialized views',
        );
      }
      throw err;
    }

    return {
      refreshedViews: ['mv_thong_ke_checkin_thang', 'mv_doanh_thu_thang_chinhanh'],
      refreshedAt: new Date().toISOString(),
      durationMs: Date.now() - start,
    };
  },
};

