import type { Pool } from 'pg';
import { hqPool } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { guarded, hqRepository, MAX_MONTHLY_TRANSFERS } from './hq.repository.js';
import type {
  CreateBranchBody,
  CreatePackageBody,
  CreateProductBody,
  CreateStaffBody,
  HqBranchesListQuery,
  HqOverviewQuery,
  HqPackagesListQuery,
  HqPayrollCommissionsQuery,
  HqPayrollExportQuery,
  HqPayrollQuery,
  HqPayrollReconcileBody,
  HqPayrollStaffDetailQuery,
  HqProductsListQuery,
  HqStaffListQuery,
  HqTransferHistoryQuery,
  TransferStaffBody,
  UpdateBranchBody,
  UpdatePackageBody,
  UpdateProductBody,
  UpdateStaffBody,
  UpdateTierBody,
} from './hq.schema.js';
import type {
  HqBranchRevenueItemDto,
  HqOverviewResponseDto,
  HqPayrollOverviewResponseDto,
  HqPayrollStaffDetailDto,
  HqStaffDetailDto,
  HqStaffListResponseDto,
  HqTransferResultDto,
} from './hq.types.js';

// ============================================================================
// Date helpers (all dates are plain 'YYYY-MM-DD' strings, computed in UTC to avoid TZ drift)
// ============================================================================
const pad2 = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
};
const firstOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`;
const lastOfMonth = (year: number, month: number) => toIso(new Date(Date.UTC(year, month, 0)));
const addMonths = (iso: string, delta: number) => {
  const d = parseIso(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + delta);
  const maxDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, maxDay));
  return toIso(d);
};
const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const round1 = (n: number) => Math.round(n * 10) / 10;

interface PayrollRange {
  month: number;
  year: number;
  half: 'full' | 'h1' | 'h2';
  from: string;
  to: string;
  daysInMonth: number;
  label: string;
}

async function resolvePayrollRange(
  month: number | undefined,
  year: number | undefined,
  half: 'full' | 'h1' | 'h2',
): Promise<PayrollRange> {
  const today = await hqRepository.today();
  const m = month ?? Number(today.slice(5, 7));
  const y = year ?? Number(today.slice(0, 4));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const base = `${y}-${pad2(m)}`;
  const from = half === 'h2' ? `${base}-16` : `${base}-01`;
  const to = half === 'h1' ? `${base}-15` : `${base}-${pad2(daysInMonth)}`;
  const halfLabel = half === 'h1' ? ' (01–15)' : half === 'h2' ? ' (16–cuối tháng)' : '';
  return { month: m, year: y, half, from, to, daysInMonth, label: `Tháng ${pad2(m)}/${y}${halfLabel}` };
}

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

// ============================================================================
// Service
// ============================================================================
export const hqService = {
  // --------------------------------------------------------------------------
  // hq-overview
  // --------------------------------------------------------------------------
  async getOverview(query: HqOverviewQuery): Promise<HqOverviewResponseDto> {
    const today = await hqRepository.today();
    let from: string;
    let to: string;
    let label: string;
    if (query.period === 'last_month') {
      const prev = addMonths(firstOfMonth(today), -1);
      from = prev;
      to = lastOfMonth(Number(prev.slice(0, 4)), Number(prev.slice(5, 7)));
      label = `Tháng ${prev.slice(5, 7)}/${prev.slice(0, 4)} (${ddmm(from)} – ${ddmmyyyy(to)})`;
    } else if (query.period === 'custom' && query.from && query.to) {
      from = query.from;
      to = query.to;
      label = `Tùy chỉnh (${ddmmyyyy(from)} – ${ddmmyyyy(to)})`;
    } else {
      from = firstOfMonth(today);
      to = today;
      label = `Tháng ${today.slice(5, 7)}/${today.slice(0, 4)} (${ddmm(from)} – ${ddmmyyyy(to)})`;
    }

    // A fully closed calendar month can be served from the refreshed materialized view.
    const isClosedMonth =
      from === firstOfMonth(from) &&
      to === lastOfMonth(Number(from.slice(0, 4)), Number(from.slice(5, 7))) &&
      to < today;

    const windowFrom = addMonths(today, -6);
    const [branchRes, tiers, topPkgs, totals] = await guarded(() =>
      Promise.all([
        hqRepository.branchRevenues(from, to, isClosedMonth),
        hqRepository.tierDistribution(),
        hqRepository.topPackages(windowFrom, today, 5),
        hqRepository.systemTotals(from, to),
      ]),
    );

    const totalRevenue = branchRes.rows.reduce((s, b) => s + b.revenue, 0);
    const branchRevenues: HqBranchRevenueItemDto[] = branchRes.rows.map((b, idx) => ({
      ...b,
      rank: idx + 1,
      revenueSharePct: totalRevenue > 0 ? round1((b.revenue / totalRevenue) * 100) : 0,
    }));

    const totalMembersInTiers = tiers.totalMembers;
    const tierItems = tiers.items.map((t) => ({
      ...t,
      percentage: totalMembersInTiers > 0 ? round1((t.memberCount / totalMembersInTiers) * 100) : 0,
    }));
    const unranked = tierItems.find((t) => t.tierCode === 'UNRANKED')?.memberCount ?? 0;

    const maxPkgRevenue = Math.max(...topPkgs.map((p) => p.revenue), 1);
    const totalCapacity = branchRevenues.reduce((s, b) => s + b.capacity, 0);
    const currentlyTraining = branchRevenues.reduce((s, b) => s + b.currentlyTraining, 0);

    return {
      period: {
        type: query.period,
        from,
        to,
        label,
        rangeLabel: `${ddmmyyyy(from)} – ${ddmmyyyy(to)}`,
        source: branchRes.source,
      },
      kpis: {
        totalRevenue,
        totalInvoices: branchRevenues.reduce((s, b) => s + b.invoiceCount, 0),
        totalMembers: totals.totalMembers,
        rankedMembers: totalMembersInTiers - unranked,
        unrankedMembers: unranked,
        totalCheckins: totals.totalCheckins,
        currentlyTraining,
        totalCapacity,
        systemOccupancyPct: totalCapacity > 0 ? round1((currentlyTraining / totalCapacity) * 100) : 0,
        activeBranches: branchRevenues.filter((b) => b.status === 'Đang hoạt động').length,
        totalBranches: branchRevenues.length,
      },
      branchRevenues,
      tierDistribution: { totalMembers: totalMembersInTiers, items: tierItems },
      topPackages6m: {
        windowFrom,
        windowTo: today,
        items: topPkgs.map((p, idx) => ({
          ...p,
          rank: idx + 1,
          shareOfTopPct: Math.round((p.revenue / maxPkgRevenue) * 100),
        })),
      },
      generatedAt: new Date().toISOString(),
    };
  },

  async refreshOverviewViews() {
    const refreshedViews = await guarded(() => hqRepository.refreshReportingViews());
    return { refreshedViews, refreshedAt: new Date().toISOString() };
  },

  // --------------------------------------------------------------------------
  // hq-catalog
  // --------------------------------------------------------------------------
  catalogSummary: () => guarded(() => hqRepository.catalogSummary()),

  // ---- branches ----
  listBranches: (q: HqBranchesListQuery) => guarded(() => hqRepository.listBranches(q)),

  async getBranch(branchId: string) {
    const b = await guarded(() => hqRepository.getBranch(branchId));
    if (!b) throw new AppError(404, 'BRANCH_NOT_FOUND', `Không tìm thấy chi nhánh ${branchId}`);
    return b;
  },

  async createBranch(body: CreateBranchBody) {
    const id = await guarded(() => hqRepository.createBranch(body));
    return this.getBranch(id);
  },

  async updateBranch(branchId: string, patch: UpdateBranchBody) {
    const cur = await this.getBranch(branchId);
    const merged = {
      branchId,
      branchName: patch.branchName ?? cur.branchName,
      status: patch.status ?? cur.status,
      address: patch.address ?? cur.address,
      phone: patch.phone ?? cur.phone,
      openTime: patch.openTime ?? cur.openTime,
      closeTime: patch.closeTime ?? cur.closeTime,
      capacity: patch.capacity ?? cur.capacity,
    };
    if (merged.closeTime.slice(0, 5) <= merged.openTime.slice(0, 5)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Giờ đóng cửa phải sau giờ mở cửa');
    }
    await guarded(() => hqRepository.updateBranch(merged));
    return this.getBranch(branchId);
  },

  async deleteBranch(branchId: string) {
    const cur = await this.getBranch(branchId);
    if (cur.referenced) throw deleteBlocked(branchId);
    try {
      await guarded(() => hqRepository.deleteBranch(branchId));
    } catch (err) {
      if (err instanceof AppError && err.code === 'FOREIGN_KEY_VIOLATION') {
        throw deleteBlocked(branchId);
      }
      throw err;
    }
    return { deleted: true, id: branchId };
  },

  // ---- packages ----
  listPackages: (q: HqPackagesListQuery, pool: Pool = hqPool) =>
    guarded(() => hqRepository.listPackages(q, pool)),

  async getPackage(packageId: string, pool: Pool = hqPool) {
    const p = await guarded(() => hqRepository.getPackage(packageId, pool));
    if (!p) throw new AppError(404, 'PACKAGE_NOT_FOUND', `Không tìm thấy gói dịch vụ ${packageId}`);
    return p;
  },

  async createPackage(body: CreatePackageBody) {
    const id = await guarded(() =>
      hqRepository.createPackage({
        packageId: body.packageId,
        packageName: body.packageName,
        category: body.category,
        durationDays: body.durationDays ?? null,
        ptSessions: body.category === 'PT 1-1' ? (body.ptSessions ?? null) : null,
        unitPrice: body.unitPrice,
      }),
    );
    return this.getPackage(id);
  },

  async updatePackage(packageId: string, patch: UpdatePackageBody) {
    const cur = await this.getPackage(packageId);
    const ptSessions = cur.category === 'PT 1-1' ? (patch.ptSessions !== undefined ? patch.ptSessions : cur.ptSessions) : null;
    if (cur.category === 'PT 1-1' && (!ptSessions || ptSessions <= 0)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Gói PT 1-1 bắt buộc phải có số buổi PT (ptSessions > 0)');
    }
    await guarded(() =>
      hqRepository.updatePackage({
        packageId,
        packageName: patch.packageName ?? cur.packageName,
        durationDays: patch.durationDays !== undefined ? patch.durationDays : cur.durationDays,
        ptSessions,
        unitPrice: patch.unitPrice ?? cur.unitPrice,
      }),
    );
    return this.getPackage(packageId);
  },

  async deletePackage(packageId: string) {
    const cur = await this.getPackage(packageId);
    if (cur.referenced) throw deleteBlocked(packageId);
    try {
      await guarded(() => hqRepository.deletePackage(packageId));
    } catch (err) {
      if (err instanceof AppError && err.code === 'FOREIGN_KEY_VIOLATION') {
        throw deleteBlocked(packageId);
      }
      throw err;
    }
    return { deleted: true, id: packageId };
  },

  // ---- products ----
  listProducts: (q: HqProductsListQuery, pool: Pool = hqPool) =>
    guarded(() => hqRepository.listProducts(q, pool)),

  async getProduct(productId: string, pool: Pool = hqPool) {
    const p = await guarded(() => hqRepository.getProduct(productId, pool));
    if (!p) throw new AppError(404, 'PRODUCT_NOT_FOUND', `Không tìm thấy sản phẩm ${productId}`);
    return p;
  },

  async createProduct(body: CreateProductBody) {
    const id = await guarded(() => hqRepository.createProduct(body));
    return this.getProduct(id);
  },

  async updateProduct(productId: string, patch: UpdateProductBody) {
    const cur = await this.getProduct(productId);
    await guarded(() =>
      hqRepository.updateProduct({
        productId,
        productName: patch.productName ?? cur.productName,
        productType: patch.productType ?? cur.productType,
        unitPrice: patch.unitPrice ?? cur.unitPrice,
      }),
    );
    return this.getProduct(productId);
  },

  async deleteProduct(productId: string) {
    const cur = await this.getProduct(productId);
    if (cur.referenced) throw deleteBlocked(productId);
    try {
      await guarded(() => hqRepository.deleteProduct(productId));
    } catch (err) {
      if (err instanceof AppError && err.code === 'FOREIGN_KEY_VIOLATION') {
        throw deleteBlocked(productId);
      }
      throw err;
    }
    return { deleted: true, id: productId };
  },

  // ---- tiers ----
  listTiers: (pool: Pool = hqPool) => guarded(() => hqRepository.listTiers(pool)),

  async updateTier(tierIdRaw: string, body: UpdateTierBody) {
    const tierId = tierIdRaw.toUpperCase();
    const tiers = await guarded(() => hqRepository.listTiers());
    const cur = tiers.find((t) => t.tierId === tierId);
    if (!cur) throw new AppError(404, 'TIER_NOT_FOUND', `Không tìm thấy hạng hội viên ${tierId}`);

    const discountRate = Math.round((body.discountRate ?? (body.discountPercent ?? 0) / 100) * 1000) / 1000;
    const proposed = tiers.map((t) =>
      t.tierId === tierId ? { ...t, spendThreshold: body.spendThreshold, discountRate } : t,
    );
    const order = ['SILVER', 'GOLD', 'PLATINUM'];
    const ranked = order.map((c) => proposed.find((t) => t.tierId === c)).filter((t): t is NonNullable<typeof t> => !!t);
    for (let i = 1; i < ranked.length; i++) {
      const prev = ranked[i - 1];
      const next = ranked[i];
      if (!prev || !next) continue;
      if (next.spendThreshold <= prev.spendThreshold) {
        throw new AppError(
          400,
          'TIER_THRESHOLD_ORDER_INVALID',
          `Ngưỡng chi tiêu của ${next.tierName} phải lớn hơn ${prev.tierName}`,
        );
      }
      if (next.discountRate < prev.discountRate) {
        throw new AppError(
          400,
          'TIER_DISCOUNT_ORDER_INVALID',
          `Tỷ lệ giảm giá của ${next.tierName} không được thấp hơn ${prev.tierName}`,
        );
      }
    }
    await guarded(() => hqRepository.updateTier(tierId, body.spendThreshold, discountRate));
    const after = await guarded(() => hqRepository.listTiers());
    const updated = after.find((t) => t.tierId === tierId);
    if (!updated) throw new AppError(404, 'TIER_NOT_FOUND', `Không tìm thấy hạng hội viên ${tierId}`);
    return updated;
  },

  // --------------------------------------------------------------------------
  // hq-hr-transfers
  // --------------------------------------------------------------------------
  async listStaff(q: HqStaffListQuery): Promise<HqStaffListResponseDto> {
    const today = await hqRepository.today();
    const month = q.month ?? Number(today.slice(5, 7));
    const year = q.year ?? Number(today.slice(0, 4));
    const monthStart = `${year}-${pad2(month)}-01`;
    const [kpis, list] = await guarded(() =>
      Promise.all([
        hqRepository.staffKpis(),
        hqRepository.listStaff({
          search: q.search,
          branchId: q.branchId,
          role: q.role,
          monthStart,
          page: q.page,
          pageSize: q.pageSize,
        }),
      ]),
    );
    return {
      items: list.items,
      total: list.total,
      page: q.page,
      pageSize: q.pageSize,
      totalPages: Math.max(1, Math.ceil(list.total / q.pageSize)),
      kpis,
      transferReferenceMonth: { month, year },
    };
  },

  async getStaffDetail(staffId: string): Promise<HqStaffDetailDto> {
    const today = await hqRepository.today();
    const staff = await guarded(() => hqRepository.getStaff(staffId, firstOfMonth(today)));
    if (!staff) throw new AppError(404, 'STAFF_NOT_FOUND', `Không tìm thấy nhân viên ${staffId}`);
    const [workHistory, upcoming] = await guarded(() =>
      Promise.all([hqRepository.staffWorkHistory(staffId), hqRepository.upcomingPtSessions(staffId)]),
    );
    return { ...staff, workHistory, upcomingPtSessionsAtCurrentBranch: upcoming };
  },

  async createStaff(body: CreateStaffBody): Promise<HqStaffDetailDto> {
    const id = await guarded(() =>
      hqRepository.createStaff({
        staffId: body.staffId,
        branchId: body.branchId,
        fullName: body.fullName,
        phone: body.phone,
        email: body.email ?? null,
        cccd: body.cccd,
        gender: body.gender ?? null,
        birthDate: body.birthDate ?? null,
        address: body.address ?? null,
        role: body.role,
        baseSalary: body.baseSalary,
        startDate: body.startDate,
      }),
    );
    return this.getStaffDetail(id);
  },

  async updateStaff(staffId: string, patch: UpdateStaffBody): Promise<HqStaffDetailDto> {
    const cur = await this.getStaffDetail(staffId);
    await guarded(() =>
      hqRepository.updateStaff({
        staffId,
        fullName: patch.fullName ?? cur.fullName,
        phone: patch.phone ?? cur.phone,
        email: patch.email !== undefined ? patch.email : cur.email,
        gender: patch.gender !== undefined ? patch.gender : cur.gender,
        birthDate: patch.birthDate !== undefined ? patch.birthDate : cur.birthDate,
        address: patch.address !== undefined ? patch.address : cur.address,
        baseSalary: patch.baseSalary ?? cur.baseSalary,
      }),
    );
    return this.getStaffDetail(staffId);
  },

  async transferStaff(staffId: string, body: TransferStaffBody): Promise<HqTransferResultDto> {
    const today = await hqRepository.today();
    const before = await guarded(() => hqRepository.getStaff(staffId, firstOfMonth(today)));
    if (!before) throw new AppError(404, 'STAFF_NOT_FOUND', `Không tìm thấy nhân viên ${staffId}`);
    if (body.effectiveDate && body.effectiveDate > addMonths(today, 12)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Ngày hiệu lực điều chuyển quá xa trong tương lai');
    }
    const upcoming = before.role === 'HLV' ? await guarded(() => hqRepository.upcomingPtSessions(staffId)) : 0;

    const r = await guarded(() =>
      hqRepository.transferStaff({
        staffId,
        toBranchId: body.toBranchId,
        newRole: body.newRole,
        effectiveDate: body.effectiveDate,
        maxPerMonth: MAX_MONTHLY_TRANSFERS,
      }),
    );
    return {
      historyId: r.historyId,
      staffId,
      fullName: r.fullName,
      fromBranchId: r.fromBranchId,
      toBranchId: body.toBranchId,
      newRole: r.newRole,
      effectiveAt: r.effectiveAt,
      monthlyTransfersAfter: r.monthlyAfter,
      remainingTransfersAfter: Math.max(0, MAX_MONTHLY_TRANSFERS - r.monthlyAfter),
      ...(upcoming > 0
        ? {
            warning: `HLV còn ${upcoming} lịch hẹn PT chưa hoàn thành tại chi nhánh cũ. Hoa hồng vẫn được phân bổ theo chi nhánh công tác tại thời điểm buổi tập.`,
          }
        : {}),
    };
  },

  listTransferHistory: (q: HqTransferHistoryQuery) => guarded(() => hqRepository.listWorkHistory(q)),

  // --------------------------------------------------------------------------
  // hq-payroll-commission
  // --------------------------------------------------------------------------
  async getPayrollOverview(q: HqPayrollQuery): Promise<HqPayrollOverviewResponseDto> {
    const range = await resolvePayrollRange(q.month, q.year, q.half);
    const base = { from: range.from, to: range.to, daysInMonth: range.daysInMonth, rate: q.commissionRate };

    const [summary, allocations] = await guarded(() =>
      Promise.all([
        hqRepository.payrollSummary({
          ...base,
          branchId: q.branchId,
          role: q.role,
          search: q.search,
          page: q.page,
          pageSize: q.pageSize,
        }),
        hqRepository.payrollBranchAllocations({ ...base, branchId: q.branchId }),
      ]),
    );
    const perStaff = await guarded(() =>
      hqRepository.commissionAllocationsForStaff(
        summary.rows.map((r) => r.staffId),
        range.from,
        range.to,
        range.daysInMonth,
        q.commissionRate,
      ),
    );

    return {
      period: {
        month: range.month,
        year: range.year,
        half: range.half,
        from: range.from,
        to: range.to,
        label: range.label,
        commissionRate: q.commissionRate,
      },
      kpis: {
        totalPayroll: summary.kpis.totalBase + summary.kpis.totalCommission,
        totalBaseSalary: summary.kpis.totalBase,
        totalPtCommission: summary.kpis.totalCommission,
        staffCount: summary.kpis.staffCount,
        completedPtSessions: summary.kpis.sessions,
      },
      summary: {
        items: summary.rows.map((r) => ({ ...r, allocations: perStaff.get(r.staffId) ?? [] })),
        total: summary.total,
        page: q.page,
        pageSize: q.pageSize,
        totalPages: Math.max(1, Math.ceil(summary.total / q.pageSize)),
      },
      branchAllocations: allocations,
      calculatedAt: new Date().toISOString(),
    };
  },

  async listPayrollCommissions(q: HqPayrollCommissionsQuery) {
    const range = await resolvePayrollRange(q.month, q.year, q.half);
    const res = await guarded(() =>
      hqRepository.payrollCommissionRecords({
        from: range.from,
        to: range.to,
        daysInMonth: range.daysInMonth,
        rate: q.commissionRate,
        branchId: q.branchId,
        trainerSearch: q.trainerSearch,
        status: q.status,
        page: q.page,
        pageSize: q.pageSize,
      }),
    );
    return {
      period: { month: range.month, year: range.year, half: range.half, label: range.label, commissionRate: q.commissionRate },
      items: res.items,
      total: res.total,
      page: q.page,
      pageSize: q.pageSize,
      totalPages: Math.max(1, Math.ceil(res.total / q.pageSize)),
    };
  },

  async getPayrollStaffDetail(staffId: string, q: HqPayrollStaffDetailQuery): Promise<HqPayrollStaffDetailDto> {
    const range = await resolvePayrollRange(q.month, q.year, q.half);
    const detail = await guarded(() => hqRepository.payrollStaffDetail(staffId, range.from, range.to, range.daysInMonth));
    if (!detail) throw new AppError(404, 'STAFF_NOT_FOUND', `Không tìm thấy nhân viên ${staffId}`);
    const allocMap = await guarded(() =>
      hqRepository.commissionAllocationsForStaff([staffId], range.from, range.to, range.daysInMonth, q.commissionRate),
    );
    const commissionByBranch = allocMap.get(staffId) ?? [];
    const sessions = commissionByBranch.reduce((s, c) => s + c.sessionsCount, 0);
    const ptCommission = commissionByBranch.reduce((s, c) => s + c.commissionAmount, 0);
    const workHistoryInPeriod = detail.history
      .filter((h) => h.days > 0)
      .map((h) => ({
        historyId: h.historyId,
        branchId: h.branchId,
        branchName: h.branchName,
        roleAtBranch: h.role,
        startDate: h.startDate,
        endDate: h.endDate,
        daysInPeriod: h.days,
        allocatedBaseSalary: Number(h.amount),
      }));
    const baseSalary = workHistoryInPeriod.reduce((s, h) => s + h.allocatedBaseSalary, 0);
    return {
      staffId: detail.staff.staffId,
      fullName: detail.staff.fullName,
      role: detail.staff.role,
      currentBranchId: detail.staff.branchId,
      currentBranchName: detail.staff.branchName,
      period: { month: range.month, year: range.year, half: range.half, label: range.label, commissionRate: q.commissionRate },
      baseSalary,
      completedSessions: sessions,
      ptCommission,
      totalIncome: baseSalary + ptCommission,
      workHistoryInPeriod,
      commissionByBranch,
    };
  },

  /**
   * Stateless re-calculation (UIDEC-07: no persisted "chốt sổ").
   * Cross-checks the dynamic payroll engine with the official DB function fn_tinh_hoa_hong_pt_thang.
   */
  async runPayrollReconciliation(body: HqPayrollReconcileBody) {
    const range = await resolvePayrollRange(body.month, body.year, 'full');
    const [dynamic, official] = await guarded(() =>
      Promise.all([
        hqRepository.payrollSummary({
          from: range.from, to: range.to, daysInMonth: range.daysInMonth, rate: body.commissionRate,
          branchId: 'all', role: 'HLV', page: 1, pageSize: 100000,
        }),
        hqRepository.officialMonthlyCommission(range.month, range.year, body.commissionRate),
      ]),
    );
    const dynMap = new Map(dynamic.rows.map((r) => [r.staffId, r.ptCommission]));
    const ids = new Set([...dynMap.keys(), ...official.keys()]);
    const mismatches: Array<{ staffId: string; dynamicCommission: number; officialCommission: number }> = [];
    let matched = 0;
    for (const id of ids) {
      const a = dynMap.get(id) ?? 0;
      const b = official.get(id) ?? 0;
      if (Math.abs(a - b) < 0.5) matched += 1;
      else mismatches.push({ staffId: id, dynamicCommission: a, officialCommission: b });
    }
    return {
      period: { month: range.month, year: range.year, label: range.label, commissionRate: body.commissionRate },
      checkedAt: new Date().toISOString(),
      trainersChecked: ids.size,
      matched,
      mismatchCount: mismatches.length,
      consistent: mismatches.length === 0,
      totals: {
        dynamicCommission: dynamic.kpis.totalCommission,
        officialCommission: [...official.values()].reduce((s, v) => s + v, 0),
      },
      mismatches: mismatches.slice(0, 50),
      note: 'Đối chiếu động, không lưu chốt sổ (UIDEC-07).',
    };
  },

  async exportPayrollCsv(q: HqPayrollExportQuery): Promise<{ filename: string; content: string }> {
    const range = await resolvePayrollRange(q.month, q.year, q.half);
    const stamp = `${range.year}-${pad2(range.month)}${range.half === 'full' ? '' : `-${range.half}`}`;
    const common = { from: range.from, to: range.to, daysInMonth: range.daysInMonth, rate: q.commissionRate };

    if (q.type === 'commissions') {
      const res = await guarded(() =>
        hqRepository.payrollCommissionRecords({
          ...common, branchId: q.branchId, status: 'all', page: 1, pageSize: 100000,
        }),
      );
      return {
        filename: `hoa-hong-pt-${stamp}.csv`,
        content: toCsv(
          ['Mã lịch hẹn', 'Mã HLV', 'Huấn luyện viên', 'Mã hội viên', 'Hội viên', 'Ngày tập', 'Bắt đầu', 'Kết thúc', 'Trạng thái lịch hẹn', 'Chi nhánh phân bổ', 'Hoa hồng', 'Đối chiếu'],
          res.items.map((r) => [
            r.appointmentId, r.trainerId, r.trainerName, r.memberId, r.memberName, r.sessionDate, r.startTime,
            r.endTime, r.appointmentStatus, r.allocatedBranchName, r.commissionAmount, r.reconcileStatus,
          ]),
        ),
      };
    }

    if (q.type === 'branches') {
      const rows = await guarded(() => hqRepository.payrollBranchAllocations({ ...common, branchId: q.branchId }));
      return {
        filename: `quy-luong-chi-nhanh-${stamp}.csv`,
        content: toCsv(
          ['Mã chi nhánh', 'Tên chi nhánh', 'Số nhân sự', 'Lương cơ bản phân bổ', 'Số buổi PT', 'Hoa hồng PT', 'Tổng quỹ lương'],
          rows.map((r) => [r.branchId, r.branchName, r.staffCount, r.allocatedBaseSalary, r.ptSessionsCount, r.allocatedPtCommission, r.totalBranchPayroll]),
        ),
      };
    }

    const res = await guarded(() =>
      hqRepository.payrollSummary({ ...common, branchId: q.branchId, role: 'all', page: 1, pageSize: 100000 }),
    );
    return {
      filename: `tong-hop-luong-${stamp}.csv`,
      content: toCsv(
        ['Mã NV', 'Họ và tên', 'Chức vụ', 'Chi nhánh hiện tại', 'Lương cơ bản', 'Số buổi PT', 'Hoa hồng PT', 'Tổng thu nhập'],
        res.rows.map((r) => [r.staffId, r.fullName, r.role, r.currentBranchName, r.baseSalary, r.completedSessions, r.ptCommission, r.totalIncome]),
      ),
    };
  },
};

function deleteBlocked(id: string): AppError {
  return new AppError(
    409,
    'DELETE_BLOCKED_REFERENCED',
    `Không thể xóa ${id} vì bản ghi đang được tham chiếu bởi hóa đơn, hội viên, nhân sự hoặc tồn kho chi nhánh. Hệ thống không tự động xóa dữ liệu lịch sử.`,
  );
}
