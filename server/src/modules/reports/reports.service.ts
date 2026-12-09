import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { reportsRepository } from './reports.repository.js';
import type {
  BranchOverviewCheckinsQuery,
  BranchOverviewQuery,
  MonthlyReportQuery,
} from './reports.schema.js';
import type {
  BranchOverviewDto,
  MonthlyCheckinRowDto,
  MonthlyRevenueRowDto,
  OverviewPeriod,
  TodayCheckinsPageDto,
} from './reports.types.js';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDdMm(isoDate: string): string {
  const [, mm, dd] = isoDate.split('-');
  return `${dd}/${mm}`;
}

function formatDdMmYyyy(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split('-');
  return `${dd}/${mm}/${yyyy}`;
}

function resolveDateRange(
  period: OverviewPeriod,
  customFrom?: string,
  customTo?: string,
): { from: string; to: string; rangeLabel: string; revenuePeriodLabel: string } {
  const now = new Date();

  if (period === 'last_month') {
    const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const from = toIsoDate(firstOfLastMonth);
    const to = toIsoDate(lastOfLastMonth);
    const monthLabel = `Tháng ${pad2(firstOfLastMonth.getMonth() + 1)}/${firstOfLastMonth.getFullYear()}`;
    return {
      from,
      to,
      rangeLabel: `${formatDdMm(from)} - ${formatDdMmYyyy(to)}`,
      revenuePeriodLabel: monthLabel,
    };
  }

  if (period === 'custom' && customFrom && customTo) {
    return {
      from: customFrom,
      to: customTo,
      rangeLabel: `${formatDdMm(customFrom)} - ${formatDdMmYyyy(customTo)}`,
      revenuePeriodLabel: `${formatDdMm(customFrom)} - ${formatDdMmYyyy(customTo)}`,
    };
  }

  // Default: this_month (from 1st of current month to today)
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = toIsoDate(firstOfMonth);
  const to = toIsoDate(now);
  const monthLabel = `Tháng ${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
  return {
    from,
    to,
    rangeLabel: `${formatDdMm(from)} - ${formatDdMmYyyy(to)}`,
    revenuePeriodLabel: monthLabel,
  };
}

function resolveBranchId(user: AuthUser, queryBranchId?: string): string {
  if (user.role === ROLES.HEADQUARTERS) {
    if (!queryBranchId) {
      throw new AppError(400, 'BRANCH_ID_REQUIRED', 'branchId query parameter is required for headquarters');
    }
    return queryBranchId;
  }

  if (!user.branchId) {
    throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required');
  }
  return user.branchId;
}

function parseHour(timeStr: string, fallback: number): number {
  const parsed = Number.parseInt(timeStr.split(':')[0] ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const reportsService = {
  async getBranchOverview(user: AuthUser, query: BranchOverviewQuery): Promise<BranchOverviewDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const branch = await reportsRepository.findBranchById(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }

    const { from, to, rangeLabel, revenuePeriodLabel } = resolveDateRange(
      query.period,
      query.from,
      query.to,
    );

    const openHour = parseHour(branch.openTime, 6);
    const closeHour = parseHour(branch.closeTime, 22);

    const [monthlyRevenue, dailyRevenue, todayCheckins, currentlyTraining, hourlyRaw] =
      await Promise.all([
        reportsRepository.getRevenueTotal(branchId, from, to),
        reportsRepository.getDailyRevenue(branchId, from, to),
        reportsRepository.getTodayCheckinCount(branchId),
        reportsRepository.getCurrentlyTrainingCount(branchId),
        reportsRepository.getHourlyOccupancyToday(branchId, openHour, closeHour, branch.capacity),
      ]);

    const currentOccupancyPct =
      branch.capacity > 0 ? Math.min(100, Math.round((currentlyTraining / branch.capacity) * 100)) : 0;

    let peakOccupancyPct = 0;
    let peakHour: string | null = null;
    for (const pt of hourlyRaw.points) {
      if (pt.occupancyPct >= peakOccupancyPct) {
        peakOccupancyPct = pt.occupancyPct;
        peakHour = pt.hour;
      }
    }

    return {
      branch,
      period: {
        type: query.period,
        from,
        to,
        rangeLabel,
      },
      kpis: {
        monthlyRevenue,
        revenuePeriodLabel,
        todayCheckins,
        currentlyTraining,
        capacity: branch.capacity,
        currentOccupancyPct,
      },
      dailyRevenue,
      hourlyOccupancy: {
        date: hourlyRaw.date,
        dateLabel: hourlyRaw.dateLabel,
        asOfTime: hourlyRaw.asOfTime,
        peakOccupancyPct,
        peakHour,
        points: hourlyRaw.points,
      },
      generatedAt: new Date().toISOString(),
    };
  },

  async getTodayCheckins(
    user: AuthUser,
    query: BranchOverviewCheckinsQuery,
  ): Promise<TodayCheckinsPageDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const { items, total } = await reportsRepository.listTodayCheckins({
      branchId,
      search: query.search,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize,
    });

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      generatedAt: new Date().toISOString(),
    };
  },

  async getMonthlyRevenue(user: AuthUser, query: MonthlyReportQuery): Promise<MonthlyRevenueRowDto[]> {
    const branchId = user.role === ROLES.HEADQUARTERS ? query.branchId : user.branchId;
    return reportsRepository.listMonthlyRevenue({ branchId, year: query.year });
  },

  async getMonthlyCheckins(user: AuthUser, query: MonthlyReportQuery): Promise<MonthlyCheckinRowDto[]> {
    const branchId = user.role === ROLES.HEADQUARTERS ? query.branchId : user.branchId;
    return reportsRepository.listMonthlyCheckins({ branchId, year: query.year });
  },
};
