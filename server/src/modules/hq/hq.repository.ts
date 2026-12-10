import type { Pool, PoolClient } from 'pg';
import { hqPool, withHqTransaction } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import type {
  HqBranchCatalogItemDto,
  HqBranchPayrollAllocationDto,
  HqBranchRevenueItemDto,
  HqCatalogSummaryDto,
  HqMembershipTierItemDto,
  HqPackageCatalogItemDto,
  HqPayrollCommissionRecordDto,
  HqPayrollStaffRowDto,
  HqProductCatalogItemDto,
  HqStaffItemDto,
  HqStaffKpisDto,
  HqTierDistributionItemDto,
  HqTopPackageItemDto,
  HqWorkHistoryItemDto,
} from './hq.types.js';

// ============================================================================
// Helpers
// ============================================================================
const num = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));

/** Map PostgreSQL / business-procedure errors (RAISE EXCEPTION ...) to API errors. */
export function toAppError(err: unknown): unknown {
  if (err instanceof AppError) return err;
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const e = err as { code?: string; message?: string; constraint?: string };
    switch (e.code) {
      case 'P0002':
        return new AppError(404, 'NOT_FOUND', e.message ?? 'Không tìm thấy bản ghi');
      case 'P0001':
      case '22023':
        return new AppError(400, 'BUSINESS_RULE_VIOLATION', e.message ?? 'Vi phạm quy tắc nghiệp vụ');
      case '23505':
        return new AppError(
          409,
          'DUPLICATE_RECORD',
          'Dữ liệu bị trùng (mã, số điện thoại, CCCD hoặc email đã tồn tại)',
          { constraint: e.constraint },
        );
      case '23503':
        return new AppError(
          400,
          'FOREIGN_KEY_VIOLATION',
          'Bản ghi tham chiếu không tồn tại hoặc đang được sử dụng',
          { constraint: e.constraint },
        );
      case '23514':
        return new AppError(400, 'CHECK_CONSTRAINT_VIOLATION', 'Dữ liệu vi phạm ràng buộc nghiệp vụ', {
          constraint: e.constraint,
        });
      case '42501':
        return new AppError(403, 'DB_PERMISSION_DENIED', 'Tài khoản CSDL không đủ quyền thực hiện thao tác này');
      default:
        return err;
    }
  }
  return err;
}

export async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toAppError(err);
  }
}

async function nextId(
  client: PoolClient,
  table: string,
  column: string,
  prefix: string,
  width: number,
): Promise<string> {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`HQ_ID:${table}`]);
  const { rows } = await client.query<{ n: string }>(
    `SELECT COALESCE(MAX(NULLIF(regexp_replace(${column}, '[^0-9]', '', 'g'), '')::bigint), 0) + 1 AS n
     FROM ${table}
     WHERE ${column} LIKE $1`,
    [`${prefix}%`],
  );
  const n = String(rows[0]?.n ?? '1');
  return `${prefix}${n.padStart(width, '0')}`;
}

function pageOf<T>(items: T[], total: number, page: number, pageSize: number) {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

const SQL_TS_FMT = `'YYYY-MM-DD"T"HH24:MI:SS'`;

// ============================================================================
// Row mappers
// ============================================================================
interface BranchRow {
  branchId: string;
  branchName: string;
  status: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  capacity: number;
  referenced: boolean;
}

const mapBranch = (r: BranchRow): HqBranchCatalogItemDto => ({
  branchId: r.branchId,
  branchName: r.branchName,
  status: r.status,
  address: r.address,
  phone: r.phone,
  openTime: r.openTime,
  closeTime: r.closeTime,
  capacity: Number(r.capacity),
  referenced: r.referenced,
});

function durationLabel(days: number | null, ptSessions: number | null, category: string): string {
  if (days === null) return category === 'PT 1-1' && ptSessions ? `Theo buổi · ${ptSessions} buổi` : 'Theo lượt (không thời hạn)';
  let base: string;
  if (days % 365 === 0) base = `${days / 365} năm`;
  else if (days % 30 === 0) base = `${days / 30} tháng`;
  else base = `${days} ngày`;
  return ptSessions ? `${base} · ${ptSessions} buổi` : base;
}

interface PackageRow {
  packageId: string;
  packageName: string;
  category: string;
  durationDays: number | null;
  ptSessions: number | null;
  unitPrice: string;
  referenced: boolean;
}

const mapPackage = (r: PackageRow): HqPackageCatalogItemDto => ({
  packageId: r.packageId,
  packageName: r.packageName,
  category: r.category,
  categoryLabel: r.category === 'PT 1-1' ? 'PT' : r.category,
  durationDays: r.durationDays === null ? null : Number(r.durationDays),
  durationLabel: durationLabel(
    r.durationDays === null ? null : Number(r.durationDays),
    r.ptSessions === null ? null : Number(r.ptSessions),
    r.category,
  ),
  ptSessions: r.ptSessions === null ? null : Number(r.ptSessions),
  unitPrice: num(r.unitPrice),
  referenced: r.referenced,
});

interface StaffRow {
  staffId: string;
  fullName: string;
  role: string;
  branchId: string;
  branchName: string;
  phone: string;
  email: string | null;
  cccd: string;
  gender: string | null;
  birthDate: string | null;
  address: string | null;
  baseSalary: string;
  startDate: string | null;
  monthlyTransfers: string;
}

export const MAX_MONTHLY_TRANSFERS = 5;

const ROLE_GROUP_LABEL: Record<string, string> = {
  HLV: 'Huấn luyện viên',
  'Lễ tân': 'Lễ tân / NVBH',
  'Nhân viên bán hàng': 'Lễ tân / NVBH',
  'Quản lý chi nhánh': 'Quản lý chi nhánh',
};

const mapStaff = (r: StaffRow): HqStaffItemDto => {
  const used = num(r.monthlyTransfers);
  return {
    staffId: r.staffId,
    fullName: r.fullName,
    role: r.role,
    roleGroupLabel: ROLE_GROUP_LABEL[r.role] ?? r.role,
    branchId: r.branchId,
    branchName: r.branchName,
    phone: r.phone,
    email: r.email,
    cccd: (r.cccd ?? '').trim(),
    gender: r.gender,
    birthDate: r.birthDate,
    address: r.address,
    baseSalary: num(r.baseSalary),
    startDate: r.startDate,
    monthlyTransfers: used,
    maxMonthlyTransfers: MAX_MONTHLY_TRANSFERS,
    remainingTransfers: Math.max(0, MAX_MONTHLY_TRANSFERS - used),
    transferLimitReached: used >= MAX_MONTHLY_TRANSFERS,
  };
};

const STAFF_SELECT = `
  nv.MaNhanVien AS "staffId",
  nv.HoTen AS "fullName",
  nv.LoaiNhanVien AS "role",
  nv.MaChiNhanh AS "branchId",
  cn.TenChiNhanh AS "branchName",
  nv.SDT AS "phone",
  nv.Email AS "email",
  nv.CCCD AS "cccd",
  nv.GioiTinh AS "gender",
  TO_CHAR(nv.NgaySinh, 'YYYY-MM-DD') AS "birthDate",
  nv.DiaChi AS "address",
  nv.MucLuongCoBan::text AS "baseSalary",
  (SELECT TO_CHAR(MIN(ls0.NgayBatDau), 'YYYY-MM-DD') FROM LICH_SU_CONG_TAC ls0
    WHERE ls0.MaNhanVien = nv.MaNhanVien) AS "startDate",
  (SELECT COUNT(*) FROM LICH_SU_CONG_TAC ls1
    WHERE ls1.MaNhanVien = nv.MaNhanVien
      AND ls1.NgayBatDau >= $MONTH_START::date
      AND ls1.NgayBatDau <  ($MONTH_START::date + INTERVAL '1 month')
      AND ls1.NgayBatDau > (SELECT MIN(ls2.NgayBatDau) FROM LICH_SU_CONG_TAC ls2
                             WHERE ls2.MaNhanVien = nv.MaNhanVien))::text AS "monthlyTransfers"
`;

// ============================================================================
// Payroll CTE (params: $1 from, $2 to, $3 days-in-month, $4 commission rate)
// ============================================================================
const PAYROLL_CTE = `
WITH days AS (
  SELECT gs::date AS day FROM generate_series($1::date, $2::date, INTERVAL '1 day') gs
),
staff_days AS (
  SELECT nv.MaNhanVien, d.day, ls.MaChiNhanh
  FROM NHAN_VIEN nv
  CROSS JOIN days d
  JOIN LATERAL (
    SELECT l.MaChiNhanh
    FROM LICH_SU_CONG_TAC l
    WHERE l.MaNhanVien = nv.MaNhanVien
      AND l.NgayBatDau::date <= d.day
      AND (l.NgayKetThuc IS NULL OR l.NgayKetThuc::date >= d.day)
    ORDER BY l.NgayBatDau DESC
    LIMIT 1
  ) ls ON TRUE
),
branch_days AS (
  SELECT MaNhanVien, MaChiNhanh, COUNT(*)::int AS days
  FROM staff_days GROUP BY MaNhanVien, MaChiNhanh
),
base_alloc AS (
  SELECT bd.MaNhanVien, bd.MaChiNhanh, bd.days,
         ROUND(nv.MucLuongCoBan * bd.days / $3::numeric, 0) AS amount
  FROM branch_days bd
  JOIN NHAN_VIEN nv ON nv.MaNhanVien = bd.MaNhanVien
),
sessions AS (
  SELECT lh.MaLichHen, lh.MaNhanVien, lh.MaHoiVien, lh.NgayTap, lh.BatDau, lh.KetThuc,
         lh.TrangThai, ls.MaChiNhanh AS alloc_branch
  FROM LICH_HEN_PT lh
  LEFT JOIN LICH_SU_CONG_TAC ls
    ON ls.MaNhanVien = lh.MaNhanVien
   AND (lh.NgayTap + lh.BatDau) >= ls.NgayBatDau
   AND (ls.NgayKetThuc IS NULL OR (lh.NgayTap + lh.BatDau) <= ls.NgayKetThuc)
  WHERE lh.NgayTap BETWEEN $1::date AND $2::date
),
paid_sessions AS (
  SELECT * FROM sessions WHERE TrangThai = 'Đã hoàn thành' AND alloc_branch IS NOT NULL
),
staff_pay AS (
  SELECT nv.MaNhanVien AS staff_id, nv.HoTen AS full_name, nv.LoaiNhanVien AS role,
         nv.MaChiNhanh AS cur_branch, cn.TenChiNhanh AS cur_branch_name,
         b.base AS base_salary,
         COALESCE(s.cnt, 0)::int AS sessions_cnt,
         COALESCE(s.cnt, 0) * $4::numeric AS commission
  FROM NHAN_VIEN nv
  JOIN CHI_NHANH cn ON cn.MaChiNhanh = nv.MaChiNhanh
  JOIN (SELECT MaNhanVien, SUM(amount) AS base FROM base_alloc GROUP BY MaNhanVien) b
    ON b.MaNhanVien = nv.MaNhanVien
  LEFT JOIN (SELECT MaNhanVien, COUNT(*) AS cnt FROM paid_sessions GROUP BY MaNhanVien) s
    ON s.MaNhanVien = nv.MaNhanVien
)
`;

function roleFilterValues(role: string): string[] | null {
  switch (role) {
    case 'all':
      return null;
    case 'HLV':
    case 'Huấn luyện viên':
      return ['HLV'];
    case 'Lễ tân':
      return ['Lễ tân'];
    case 'Nhân viên bán hàng':
      return ['Nhân viên bán hàng'];
    case 'Lễ tân / NVBH':
      return ['Lễ tân', 'Nhân viên bán hàng'];
    case 'Quản lý chi nhánh':
      return ['Quản lý chi nhánh'];
    default:
      return [role];
  }
}

// ============================================================================
// Repository
// ============================================================================
export const hqRepository = {
  async today(): Promise<string> {
    const { rows } = await hqPool.query<{ d: string }>(`SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS d`);
    return rows[0]?.d ?? new Date().toISOString().slice(0, 10);
  },

  // --------------------------------------------------------------------------
  // hq-overview
  // --------------------------------------------------------------------------
  async branchRevenues(from: string, to: string, useMaterializedView: boolean): Promise<{
    rows: Array<Omit<HqBranchRevenueItemDto, 'rank' | 'revenueSharePct'>>;
    source: 'materialized_view' | 'live_table';
  }> {
    const revenueLive = `
      SELECT MaChiNhanh, SUM(ThanhTien) AS revenue, COUNT(*) AS cnt
      FROM HOA_DON
      WHERE TrangThai = 'Đã thanh toán'
        AND NgayLap >= $1::date AND NgayLap < ($2::date + 1)
      GROUP BY MaChiNhanh`;
    const revenueMv = `
      SELECT MaChiNhanh, SUM(DoanhThuThucThu) AS revenue, SUM(SoHoaDon) AS cnt
      FROM mv_doanh_thu_thang_chinhanh
      WHERE Thang = date_trunc('month', $1::date)::date
      GROUP BY MaChiNhanh`;

    const build = (revenueSql: string) => `
      SELECT cn.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName", cn.TrangThai AS "status",
             cn.SucChua AS "capacity",
             COALESCE(r.revenue, 0)::text AS "revenue", COALESCE(r.cnt, 0)::text AS "invoiceCount",
             COALESCE(c.cnt, 0)::text AS "checkinCount", COALESCE(a.cnt, 0)::text AS "currentlyTraining"
      FROM CHI_NHANH cn
      LEFT JOIN (${revenueSql}) r ON r.MaChiNhanh = cn.MaChiNhanh
      LEFT JOIN (
        SELECT MaChiNhanh, COUNT(*) AS cnt FROM CHECK_IN
        WHERE ThoiGianVao >= $1::date AND ThoiGianVao < ($2::date + 1)
        GROUP BY MaChiNhanh
      ) c ON c.MaChiNhanh = cn.MaChiNhanh
      LEFT JOIN (SELECT MaChiNhanh, COUNT(*) AS cnt FROM CHECK_IN_ACTIVE GROUP BY MaChiNhanh) a
        ON a.MaChiNhanh = cn.MaChiNhanh
      ORDER BY COALESCE(r.revenue, 0) DESC, cn.MaChiNhanh ASC`;

    type Row = {
      branchId: string; branchName: string; status: string; capacity: number;
      revenue: string; invoiceCount: string; checkinCount: string; currentlyTraining: string;
    };
    const map = (rows: Row[]) =>
      rows.map((r) => ({
        branchId: r.branchId,
        shortCode: r.branchId,
        branchName: r.branchName,
        status: r.status,
        capacity: Number(r.capacity),
        revenue: num(r.revenue),
        invoiceCount: num(r.invoiceCount),
        checkinCount: num(r.checkinCount),
        currentlyTraining: num(r.currentlyTraining),
      }));

    if (useMaterializedView) {
      try {
        const res = await hqPool.query<Row>(build(revenueMv), [from, to]);
        return { rows: map(res.rows), source: 'materialized_view' };
      } catch {
        /* MV missing or not populated -> fall back to live table */
      }
    }
    const res = await hqPool.query<Row>(build(revenueLive), [from, to]);
    return { rows: map(res.rows), source: 'live_table' };
  },

  async tierDistribution(): Promise<{ totalMembers: number; items: Array<Omit<HqTierDistributionItemDto, 'percentage'>> }> {
    // "Chưa có hạng" = hội viên chưa phát sinh chi tiêu hợp lệ trong năm hiện tại (TongChiTieuNam = 0)
    const { rows } = await hqPool.query<{ code: string; name: string; cnt: string; ord: number }>(
      `
      SELECT 'UNRANKED' AS code, 'Chưa có hạng' AS name,
             (SELECT COUNT(*) FROM HOI_VIEN WHERE TongChiTieuNam <= 0)::text AS cnt, 0 AS ord
      UNION ALL
      SELECT h.MaHang, h.TenHang,
             (SELECT COUNT(*) FROM HOI_VIEN hv WHERE hv.MaHang = h.MaHang AND hv.TongChiTieuNam > 0)::text,
             1 + ROW_NUMBER() OVER (ORDER BY h.DieuKienChiTieu ASC)::int
      FROM HANG_HOI_VIEN h
      ORDER BY ord
      `,
    );
    const items = rows.map((r) => ({ tierCode: r.code, tierName: r.name, memberCount: num(r.cnt) }));
    const totalMembers = items.reduce((s, i) => s + i.memberCount, 0);
    return { totalMembers, items };
  },

  async topPackages(from: string, to: string, limit: number): Promise<Array<Omit<HqTopPackageItemDto, 'rank' | 'shareOfTopPct'>>> {
    const { rows } = await hqPool.query<{
      packageId: string; packageName: string; category: string; soldCount: string; revenue: string;
    }>(
      `
      SELECT g.MaGoi AS "packageId", g.TenGoi AS "packageName", g.PhanLoaiDichVu AS "category",
             SUM(ct.SoLuong)::text AS "soldCount", SUM(ct.ThanhTien)::text AS "revenue"
      FROM CHI_TIET_DICH_VU ct
      JOIN HOA_DON hd ON hd.MaHoaDon = ct.MaHoaDon
      JOIN GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
      WHERE hd.TrangThai = 'Đã thanh toán'
        AND hd.NgayLap >= $1::date AND hd.NgayLap < ($2::date + 1)
      GROUP BY g.MaGoi, g.TenGoi, g.PhanLoaiDichVu
      ORDER BY SUM(ct.ThanhTien) DESC, g.MaGoi ASC
      LIMIT $3
      `,
      [from, to, limit],
    );
    return rows.map((r) => ({
      packageId: r.packageId,
      packageName: r.packageName,
      category: r.category,
      soldCount: num(r.soldCount),
      revenue: num(r.revenue),
    }));
  },

  async systemTotals(from: string, to: string): Promise<{ totalMembers: number; totalCheckins: number }> {
    const { rows } = await hqPool.query<{ members: string; checkins: string }>(
      `SELECT (SELECT COUNT(*) FROM HOI_VIEN)::text AS members,
              (SELECT COUNT(*) FROM CHECK_IN WHERE ThoiGianVao >= $1::date AND ThoiGianVao < ($2::date + 1))::text AS checkins`,
      [from, to],
    );
    return { totalMembers: num(rows[0]?.members), totalCheckins: num(rows[0]?.checkins) };
  },

  async refreshReportingViews(): Promise<string[]> {
    await hqPool.query(`CALL public.sp_hq_lam_moi_bao_cao_mv()`);
    return ['mv_doanh_thu_thang_chinhanh', 'mv_thong_ke_checkin_thang'];
  },

  // --------------------------------------------------------------------------
  // hq-catalog
  // --------------------------------------------------------------------------
  async catalogSummary(): Promise<HqCatalogSummaryDto> {
    const { rows } = await hqPool.query<{ b: string; p: string; s: string; t: string }>(
      `SELECT (SELECT COUNT(*) FROM CHI_NHANH)::text AS b, (SELECT COUNT(*) FROM GOI_DICH_VU)::text AS p,
              (SELECT COUNT(*) FROM SAN_PHAM)::text AS s, (SELECT COUNT(*) FROM HANG_HOI_VIEN)::text AS t`,
    );
    return {
      branchesCount: num(rows[0]?.b),
      packagesCount: num(rows[0]?.p),
      productsCount: num(rows[0]?.s),
      tiersCount: num(rows[0]?.t),
    };
  },

  // ---- branches ----
  async listBranches(q: { search?: string | undefined; status: string; sort: string; page: number; pageSize: number }) {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      where.push(`(LOWER(cn.MaChiNhanh) LIKE $${params.length} OR LOWER(cn.TenChiNhanh) LIKE $${params.length} OR LOWER(cn.DiaChi) LIKE $${params.length})`);
    }
    if (q.status !== 'all') {
      params.push(q.status);
      where.push(`cn.TrangThai = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order =
      q.sort === 'name' ? 'cn.TenChiNhanh ASC' : q.sort === 'capacity_desc' ? 'cn.SucChua DESC, cn.MaChiNhanh ASC' : 'cn.MaChiNhanh ASC';

    const total = num(
      (await hqPool.query<{ c: string }>(`SELECT COUNT(*)::text AS c FROM CHI_NHANH cn ${whereSql}`, params)).rows[0]?.c,
    );
    params.push(q.pageSize, (q.page - 1) * q.pageSize);
    const { rows } = await hqPool.query<BranchRow>(
      `
      SELECT cn.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName", cn.TrangThai AS "status",
             cn.DiaChi AS "address", cn.SoDienThoai AS "phone",
             TO_CHAR(cn.GioMoCua, 'HH24:MI') AS "openTime", TO_CHAR(cn.GioDongCua, 'HH24:MI') AS "closeTime",
             cn.SucChua AS "capacity",
             (EXISTS (SELECT 1 FROM NHAN_VIEN x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM HOA_DON x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM TON_KHO x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM PHIEU_CHUYEN_KHO x WHERE x.MaChiNhanhXuat = cn.MaChiNhanh OR x.MaChiNhanhNhap = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_LAM_VIEC_PT x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_HEN_PT x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_SU_CONG_TAC x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM CHECK_IN x WHERE x.MaChiNhanh = cn.MaChiNhanh)) AS "referenced"
      FROM CHI_NHANH cn
      ${whereSql}
      ORDER BY ${order}
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params,
    );
    return pageOf(rows.map(mapBranch), total, q.page, q.pageSize);
  },

  async getBranch(branchId: string): Promise<HqBranchCatalogItemDto | null> {
    const { rows } = await hqPool.query<BranchRow>(
      `
      SELECT cn.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName", cn.TrangThai AS "status",
             cn.DiaChi AS "address", cn.SoDienThoai AS "phone",
             TO_CHAR(cn.GioMoCua, 'HH24:MI') AS "openTime", TO_CHAR(cn.GioDongCua, 'HH24:MI') AS "closeTime",
             cn.SucChua AS "capacity",
             (EXISTS (SELECT 1 FROM NHAN_VIEN x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM HOA_DON x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM TON_KHO x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM PHIEU_CHUYEN_KHO x WHERE x.MaChiNhanhXuat = cn.MaChiNhanh OR x.MaChiNhanhNhap = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_LAM_VIEC_PT x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_HEN_PT x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM LICH_SU_CONG_TAC x WHERE x.MaChiNhanh = cn.MaChiNhanh)
              OR EXISTS (SELECT 1 FROM CHECK_IN x WHERE x.MaChiNhanh = cn.MaChiNhanh)) AS "referenced"
      FROM CHI_NHANH cn WHERE cn.MaChiNhanh = $1
      `,
      [branchId],
    );
    const row = rows[0];
    return row ? mapBranch(row) : null;
  },

  async createBranch(b: {
    branchId?: string | undefined; branchName: string; status: string; address: string;
    phone: string; openTime: string; closeTime: string; capacity: number;
  }): Promise<string> {
    return withHqTransaction(async (client) => {
      const id = b.branchId ?? (await nextId(client, 'CHI_NHANH', 'MaChiNhanh', 'CN', 2));
      await client.query(`CALL public.sp_hq_tao_chi_nhanh($1,$2,$3,$4,$5,$6::time,$7::time,$8)`, [
        id, b.branchName, b.status, b.address, b.phone, b.openTime, b.closeTime, b.capacity,
      ]);
      return id;
    });
  },

  async updateBranch(b: {
    branchId: string; branchName: string; status: string; address: string;
    phone: string; openTime: string; closeTime: string; capacity: number;
  }): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_cap_nhat_chi_nhanh($1,$2,$3,$4,$5,$6::time,$7::time,$8)`, [
      b.branchId, b.branchName, b.status, b.address, b.phone, b.openTime, b.closeTime, b.capacity,
    ]);
  },

  async deleteBranch(branchId: string): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_xoa_chi_nhanh($1)`, [branchId]);
  },

  // ---- packages ----
  async listPackages(
    q: { search?: string | undefined; category: string; sort: string; page: number; pageSize: number },
    pool: Pool = hqPool,
  ) {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      where.push(`(LOWER(g.MaGoi) LIKE $${params.length} OR LOWER(g.TenGoi) LIKE $${params.length})`);
    }
    if (q.category !== 'all') {
      params.push(q.category);
      where.push(`g.PhanLoaiDichVu = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = q.sort === 'price_asc' ? 'g.DonGiaNiemYet ASC, g.MaGoi ASC' : q.sort === 'price_desc' ? 'g.DonGiaNiemYet DESC, g.MaGoi ASC' : 'g.MaGoi ASC';
    const total = num((await pool.query<{ c: string }>(`SELECT COUNT(*)::text AS c FROM GOI_DICH_VU g ${whereSql}`, params)).rows[0]?.c);
    params.push(q.pageSize, (q.page - 1) * q.pageSize);
    const { rows } = await pool.query<PackageRow>(
      `
      SELECT g.MaGoi AS "packageId", g.TenGoi AS "packageName", g.PhanLoaiDichVu AS "category",
             g.ThoiHanSuDung AS "durationDays", g.SoBuoiPT AS "ptSessions", g.DonGiaNiemYet::text AS "unitPrice",
             (EXISTS (SELECT 1 FROM CHI_TIET_DICH_VU x WHERE x.MaGoi = g.MaGoi)
              OR EXISTS (SELECT 1 FROM DANG_KY_GOI x WHERE x.MaGoi = g.MaGoi)) AS "referenced"
      FROM GOI_DICH_VU g
      ${whereSql}
      ORDER BY ${order}
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params,
    );
    return pageOf(rows.map(mapPackage), total, q.page, q.pageSize);
  },

  async getPackage(packageId: string, pool: Pool = hqPool): Promise<HqPackageCatalogItemDto | null> {
    const { rows } = await pool.query<PackageRow>(
      `
      SELECT g.MaGoi AS "packageId", g.TenGoi AS "packageName", g.PhanLoaiDichVu AS "category",
             g.ThoiHanSuDung AS "durationDays", g.SoBuoiPT AS "ptSessions", g.DonGiaNiemYet::text AS "unitPrice",
             (EXISTS (SELECT 1 FROM CHI_TIET_DICH_VU x WHERE x.MaGoi = g.MaGoi)
              OR EXISTS (SELECT 1 FROM DANG_KY_GOI x WHERE x.MaGoi = g.MaGoi)) AS "referenced"
      FROM GOI_DICH_VU g WHERE g.MaGoi = $1
      `,
      [packageId],
    );
    const row = rows[0];
    return row ? mapPackage(row) : null;
  },

  async createPackage(p: {
    packageId?: string | undefined; packageName: string; category: string;
    durationDays: number | null; ptSessions: number | null; unitPrice: number;
  }): Promise<string> {
    return withHqTransaction(async (client) => {
      const id = p.packageId ?? (await nextId(client, 'GOI_DICH_VU', 'MaGoi', 'GDV', 2));
      await client.query(`CALL public.sp_hq_tao_goi_dich_vu($1,$2,$3,$4,$5,$6)`, [
        id, p.packageName, p.category, p.durationDays, p.unitPrice, p.ptSessions,
      ]);
      return id;
    });
  },

  async updatePackage(p: {
    packageId: string; packageName: string; durationDays: number | null; ptSessions: number | null; unitPrice: number;
  }): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_cap_nhat_goi_dich_vu($1,$2,$3,$4,$5)`, [
      p.packageId, p.packageName, p.durationDays, p.unitPrice, p.ptSessions,
    ]);
  },

  async deletePackage(packageId: string): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_xoa_goi_dich_vu($1)`, [packageId]);
  },

  // ---- products ----
  async listProducts(
    q: { search?: string | undefined; productType: string; sort: string; page: number; pageSize: number },
    pool: Pool = hqPool,
  ) {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      where.push(`(LOWER(s.MaSanPham) LIKE $${params.length} OR LOWER(s.TenSanPham) LIKE $${params.length})`);
    }
    if (q.productType !== 'all') {
      params.push(q.productType);
      where.push(`s.LoaiSanPham = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = q.sort === 'price_asc' ? 's.DonGiaNiemYet ASC, s.MaSanPham ASC' : q.sort === 'price_desc' ? 's.DonGiaNiemYet DESC, s.MaSanPham ASC' : 's.MaSanPham ASC';
    const total = num((await pool.query<{ c: string }>(`SELECT COUNT(*)::text AS c FROM SAN_PHAM s ${whereSql}`, params)).rows[0]?.c);
    params.push(q.pageSize, (q.page - 1) * q.pageSize);
    const { rows } = await pool.query<{
      productId: string; productName: string; productType: string; unitPrice: string; stock: string; referenced: boolean;
    }>(
      `
      SELECT s.MaSanPham AS "productId", s.TenSanPham AS "productName", s.LoaiSanPham AS "productType",
             s.DonGiaNiemYet::text AS "unitPrice",
             COALESCE((SELECT SUM(t.SoLuongTon) FROM TON_KHO t WHERE t.MaSanPham = s.MaSanPham), 0)::text AS "stock",
             (EXISTS (SELECT 1 FROM CHI_TIET_SAN_PHAM x WHERE x.MaSanPham = s.MaSanPham)
              OR EXISTS (SELECT 1 FROM TON_KHO x WHERE x.MaSanPham = s.MaSanPham)
              OR EXISTS (SELECT 1 FROM CHI_TIET_PHIEU_CHUYEN_KHO x WHERE x.MaSanPham = s.MaSanPham)) AS "referenced"
      FROM SAN_PHAM s
      ${whereSql}
      ORDER BY ${order}
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params,
    );
    const items: HqProductCatalogItemDto[] = rows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      productType: r.productType,
      unitPrice: num(r.unitPrice),
      totalStockAcrossBranches: num(r.stock),
      referenced: r.referenced,
    }));
    return pageOf(items, total, q.page, q.pageSize);
  },

  async getProduct(productId: string, pool: Pool = hqPool): Promise<HqProductCatalogItemDto | null> {
    const { rows } = await pool.query<{
      productId: string; productName: string; productType: string; unitPrice: string; stock: string; referenced: boolean;
    }>(
      `
      SELECT s.MaSanPham AS "productId", s.TenSanPham AS "productName", s.LoaiSanPham AS "productType",
             s.DonGiaNiemYet::text AS "unitPrice",
             COALESCE((SELECT SUM(t.SoLuongTon) FROM TON_KHO t WHERE t.MaSanPham = s.MaSanPham), 0)::text AS "stock",
             (EXISTS (SELECT 1 FROM CHI_TIET_SAN_PHAM x WHERE x.MaSanPham = s.MaSanPham)
              OR EXISTS (SELECT 1 FROM TON_KHO x WHERE x.MaSanPham = s.MaSanPham)
              OR EXISTS (SELECT 1 FROM CHI_TIET_PHIEU_CHUYEN_KHO x WHERE x.MaSanPham = s.MaSanPham)) AS "referenced"
      FROM SAN_PHAM s WHERE s.MaSanPham = $1
      `,
      [productId],
    );
    const r = rows[0];
    return r
      ? {
          productId: r.productId, productName: r.productName, productType: r.productType,
          unitPrice: num(r.unitPrice), totalStockAcrossBranches: num(r.stock), referenced: r.referenced,
        }
      : null;
  },

  async createProduct(p: { productId?: string | undefined; productName: string; productType: string; unitPrice: number }): Promise<string> {
    return withHqTransaction(async (client) => {
      const id = p.productId ?? (await nextId(client, 'SAN_PHAM', 'MaSanPham', 'SP', 2));
      await client.query(`CALL public.sp_hq_tao_san_pham($1,$2,$3,$4)`, [id, p.productName, p.unitPrice, p.productType]);
      return id;
    });
  },

  async updateProduct(p: { productId: string; productName: string; productType: string; unitPrice: number }): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_cap_nhat_san_pham($1,$2,$3,$4)`, [p.productId, p.productName, p.unitPrice, p.productType]);
  },

  async deleteProduct(productId: string): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_xoa_san_pham($1)`, [productId]);
  },

  // ---- tiers ----
  async listTiers(pool: Pool = hqPool): Promise<HqMembershipTierItemDto[]> {
    const { rows } = await pool.query<{ id: string; name: string; threshold: string; rate: string; members: string }>(
      `
      SELECT h.MaHang AS "id", h.TenHang AS "name", h.DieuKienChiTieu::text AS "threshold",
             h.TyLeChietKhau::text AS "rate",
             (SELECT COUNT(*) FROM HOI_VIEN hv WHERE hv.MaHang = h.MaHang)::text AS "members"
      FROM HANG_HOI_VIEN h
      ORDER BY h.DieuKienChiTieu ASC, h.MaHang ASC
      `,
    );
    return rows.map((r) => ({
      tierId: r.id,
      tierName: r.name,
      spendThreshold: num(r.threshold),
      discountRate: num(r.rate),
      discountPercent: Math.round(num(r.rate) * 10000) / 100,
      pointsPolicy: '100.000 VNĐ = 1 điểm (tính tự động khi thanh toán hóa đơn)',
      memberCount: num(r.members),
    }));
  },

  async updateTier(tierId: string, spendThreshold: number, discountRate: number): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_cap_nhat_hang_hoi_vien($1,$2,$3)`, [tierId, spendThreshold, discountRate]);
  },

  // --------------------------------------------------------------------------
  // hq-hr-transfers
  // --------------------------------------------------------------------------
  async staffKpis(): Promise<HqStaffKpisDto> {
    const { rows } = await hqPool.query<{ total: string; hlv: string; fd: string; mgr: string }>(
      `SELECT COUNT(*)::text AS total,
              COUNT(*) FILTER (WHERE LoaiNhanVien = 'HLV')::text AS hlv,
              COUNT(*) FILTER (WHERE LoaiNhanVien IN ('Lễ tân','Nhân viên bán hàng'))::text AS fd,
              COUNT(*) FILTER (WHERE LoaiNhanVien = 'Quản lý chi nhánh')::text AS mgr
       FROM NHAN_VIEN`,
    );
    const r = rows[0];
    return { totalStaff: num(r?.total), trainersCount: num(r?.hlv), frontDeskCount: num(r?.fd), managersCount: num(r?.mgr) };
  },

  async listStaff(q: {
    search?: string | undefined; branchId: string; role: string; monthStart: string; page: number; pageSize: number;
  }): Promise<{ items: HqStaffItemDto[]; total: number }> {
    const where: string[] = [];
    const params: unknown[] = [q.monthStart];
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      const i = params.length;
      where.push(`(LOWER(nv.MaNhanVien) LIKE $${i} OR LOWER(nv.HoTen) LIKE $${i} OR REPLACE(nv.SDT,' ','') LIKE REPLACE($${i},' ','') OR nv.CCCD LIKE $${i})`);
    }
    if (q.branchId !== 'all') {
      params.push(q.branchId);
      where.push(`nv.MaChiNhanh = $${params.length}`);
    }
    const roles = roleFilterValues(q.role);
    if (roles) {
      params.push(roles);
      where.push(`nv.LoaiNhanVien = ANY($${params.length}::text[])`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countParams = params.slice(1);
    // The count query does not use $1 (month start) -> renumber by building a separate where clause
    const countWhere = whereSql.replace(/\$(\d+)/g, (_m, d: string) => `$${Number(d) - 1}`);
    const total = num(
      (await hqPool.query<{ c: string }>(`SELECT COUNT(*)::text AS c FROM NHAN_VIEN nv ${countWhere}`, countParams)).rows[0]?.c,
    );
    params.push(q.pageSize, (q.page - 1) * q.pageSize);
    const { rows } = await hqPool.query<StaffRow>(
      `
      SELECT ${STAFF_SELECT.replace(/\$MONTH_START/g, '$1')}
      FROM NHAN_VIEN nv
      JOIN CHI_NHANH cn ON cn.MaChiNhanh = nv.MaChiNhanh
      ${whereSql}
      ORDER BY nv.MaNhanVien ASC
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params,
    );
    return { items: rows.map(mapStaff), total };
  },

  async getStaff(staffId: string, monthStart: string): Promise<HqStaffItemDto | null> {
    const { rows } = await hqPool.query<StaffRow>(
      `
      SELECT ${STAFF_SELECT.replace(/\$MONTH_START/g, '$2')}
      FROM NHAN_VIEN nv
      JOIN CHI_NHANH cn ON cn.MaChiNhanh = nv.MaChiNhanh
      WHERE nv.MaNhanVien = $1
      `,
      [staffId, monthStart],
    );
    const row = rows[0];
    return row ? mapStaff(row) : null;
  },

  async staffWorkHistory(staffId: string): Promise<HqWorkHistoryItemDto[]> {
    const res = await this.listWorkHistory({
      staffId, branchId: 'all', status: 'all', page: 1, pageSize: 500,
    });
    return res.items;
  },

  async upcomingPtSessions(staffId: string): Promise<number> {
    const { rows } = await hqPool.query<{ c: string }>(
      `SELECT COUNT(*)::text AS c FROM LICH_HEN_PT
       WHERE MaNhanVien = $1 AND TrangThai = 'Đã đặt' AND NgayTap >= CURRENT_DATE`,
      [staffId],
    );
    return num(rows[0]?.c);
  },

  async listWorkHistory(q: {
    search?: string | undefined; staffId?: string | undefined; branchId: string; fromDate?: string | undefined;
    toDate?: string | undefined; status: string; page: number; pageSize: number;
  }): Promise<{ items: HqWorkHistoryItemDto[]; total: number; page: number; pageSize: number; totalPages: number }> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.staffId) {
      params.push(q.staffId);
      where.push(`ls.MaNhanVien = $${params.length}`);
    }
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      where.push(`(LOWER(ls.MaNhanVien) LIKE $${params.length} OR LOWER(nv.HoTen) LIKE $${params.length})`);
    }
    if (q.branchId !== 'all') {
      params.push(q.branchId);
      where.push(`ls.MaChiNhanh = $${params.length}`);
    }
    if (q.fromDate) {
      params.push(q.fromDate);
      where.push(`ls.NgayBatDau >= $${params.length}::date`);
    }
    if (q.toDate) {
      params.push(q.toDate);
      where.push(`ls.NgayBatDau < ($${params.length}::date + 1)`);
    }
    if (q.status === 'active') where.push('ls.NgayKetThuc IS NULL');
    if (q.status === 'ended') where.push('ls.NgayKetThuc IS NOT NULL');
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const from = `FROM LICH_SU_CONG_TAC ls
      JOIN NHAN_VIEN nv ON nv.MaNhanVien = ls.MaNhanVien
      JOIN CHI_NHANH cn ON cn.MaChiNhanh = ls.MaChiNhanh ${whereSql}`;
    const total = num((await hqPool.query<{ c: string }>(`SELECT COUNT(*)::text AS c ${from}`, params)).rows[0]?.c);
    params.push(q.pageSize, (q.page - 1) * q.pageSize);
    const { rows } = await hqPool.query<{
      historyId: string; staffId: string; fullName: string; roleAtBranch: string; branchId: string;
      branchName: string; startDate: string; endDate: string | null;
    }>(
      `
      SELECT ls.MaLichSu AS "historyId", ls.MaNhanVien AS "staffId", nv.HoTen AS "fullName",
             ls.ChucVuTaiChiNhanh AS "roleAtBranch", ls.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName",
             TO_CHAR(ls.NgayBatDau, ${SQL_TS_FMT}) AS "startDate",
             TO_CHAR(ls.NgayKetThuc, ${SQL_TS_FMT}) AS "endDate"
      ${from}
      ORDER BY ls.NgayBatDau DESC, ls.MaLichSu DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params,
    );
    const items: HqWorkHistoryItemDto[] = rows.map((r) => ({
      ...r,
      status: r.endDate === null ? 'Hiện tại' : 'Đã kết thúc',
    }));
    return pageOf(items, total, q.page, q.pageSize);
  },

  async createStaff(s: {
    staffId?: string | undefined; branchId: string; fullName: string; phone: string; email: string | null;
    cccd: string; gender: string | null; birthDate: string | null; address: string | null; role: string;
    baseSalary: number; startDate?: string | undefined;
  }): Promise<string> {
    return withHqTransaction(async (client) => {
      const id = s.staffId ?? (await nextId(client, 'NHAN_VIEN', 'MaNhanVien', 'NV', 3));
      const lsId = await nextId(client, 'LICH_SU_CONG_TAC', 'MaLichSu', 'LS', 5);
      await client.query(
        `CALL public.sp_hq_tao_nhan_vien($1,$2,$3,$4,$5,$6,$7,$8::date,$9,$10,$11,$12,$13::timestamp)`,
        [
          id, s.branchId, s.fullName, s.phone, s.email, s.cccd, s.gender, s.birthDate, s.address,
          s.role, s.baseSalary, lsId, s.startDate ? `${s.startDate} 00:00:00` : null,
        ],
      );
      return id;
    });
  },

  async updateStaff(s: {
    staffId: string; fullName: string; phone: string; email: string | null; gender: string | null;
    birthDate: string | null; address: string | null; baseSalary: number;
  }): Promise<void> {
    await hqPool.query(`CALL public.sp_hq_cap_nhat_nhan_vien($1,$2,$3,$4,$5,$6::date,$7,$8)`, [
      s.staffId, s.fullName, s.phone, s.email, s.gender, s.birthDate, s.address, s.baseSalary,
    ]);
  },

  /**
   * Atomic transfer. Locks the employee row first, enforces the 5-transfers/month rule (CN-23)
   * inside the same transaction, then delegates to sp_hq_dieu_chuyen_nhan_vien (keeps LICH_SU_CONG_TAC consistent).
   */
  async transferStaff(p: {
    staffId: string; toBranchId: string; newRole?: string | undefined; effectiveDate?: string | undefined; maxPerMonth: number;
  }): Promise<{
    historyId: string; fromBranchId: string; fullName: string; newRole: string; effectiveAt: string; monthlyAfter: number;
  }> {
    return withHqTransaction(async (client) => {
      // Serialize concurrent transfers for the same employee without requiring table UPDATE privilege on fitnesslife_hq
      // (sp_hq_dieu_chuyen_nhan_vien acquires row-level FOR UPDATE locks inside SECURITY DEFINER).
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`HQ_TRANSFER:${p.staffId}`]);
      const cur = await client.query<{ branch: string; role: string; name: string }>(
        `SELECT MaChiNhanh AS branch, LoaiNhanVien AS role, HoTen AS name FROM NHAN_VIEN WHERE MaNhanVien = $1`,
        [p.staffId],
      );
      const row = cur.rows[0];
      if (!row) throw new AppError(404, 'STAFF_NOT_FOUND', `Không tìm thấy nhân viên ${p.staffId}`);

      // Compute monotonic effective timestamp:
      // - If effectiveDate is omitted (or equals today / active assignment's start date), ensure >= active NgayBatDau + 2s
      // - If effectiveDate is an earlier date than active NgayBatDau::date, preserve effectiveDate 00:00:00 so DB rejects backdating
      const tsRes = await client.query<{ eff: string; monthStart: string }>(
        `
        WITH active_ls AS (
          SELECT NgayBatDau
          FROM LICH_SU_CONG_TAC
          WHERE MaNhanVien = $1 AND NgayKetThuc IS NULL
          ORDER BY NgayBatDau DESC
          LIMIT 1
        ),
        resolved AS (
          SELECT CASE
            WHEN $2::date IS NULL THEN
              GREATEST(
                clock_timestamp(),
                COALESCE((SELECT NgayBatDau + INTERVAL '2 seconds' FROM active_ls), clock_timestamp())
              )
            WHEN EXISTS (SELECT 1 FROM active_ls WHERE $2::date < NgayBatDau::date) THEN
              $2::timestamp
            WHEN $2::date = CURRENT_DATE THEN
              GREATEST(
                clock_timestamp(),
                COALESCE((SELECT NgayBatDau + INTERVAL '2 seconds' FROM active_ls), clock_timestamp())
              )
            ELSE
              GREATEST(
                $2::timestamp,
                COALESCE((SELECT NgayBatDau + INTERVAL '2 seconds' FROM active_ls), $2::timestamp)
              )
          END AS eff_ts
        )
        SELECT
          TO_CHAR(eff_ts, 'YYYY-MM-DD HH24:MI:SS.US') AS eff,
          TO_CHAR(date_trunc('month', eff_ts), 'YYYY-MM-DD') AS "monthStart"
        FROM resolved
        `,
        [p.staffId, p.effectiveDate ?? null],
      );
      const effective = tsRes.rows[0]?.eff ?? null;
      const monthStart = tsRes.rows[0]?.monthStart ?? '1970-01-01';
      const used = await client.query<{ c: string }>(
        `SELECT COUNT(*)::text AS c FROM LICH_SU_CONG_TAC ls
         WHERE ls.MaNhanVien = $1
           AND ls.NgayBatDau >= $2::date AND ls.NgayBatDau < ($2::date + INTERVAL '1 month')
           AND ls.NgayBatDau > (SELECT MIN(x.NgayBatDau) FROM LICH_SU_CONG_TAC x WHERE x.MaNhanVien = $1)`,
        [p.staffId, monthStart],
      );
      const usedCount = num(used.rows[0]?.c);
      if (usedCount >= p.maxPerMonth) {
        throw new AppError(
          409,
          'TRANSFER_LIMIT_REACHED',
          `Nhân viên ${p.staffId} đã đạt giới hạn ${p.maxPerMonth} lượt điều chuyển trong tháng ${monthStart.slice(5, 7)}/${monthStart.slice(0, 4)}`,
          { used: usedCount, max: p.maxPerMonth },
        );
      }

      const historyId = await nextId(client, 'LICH_SU_CONG_TAC', 'MaLichSu', 'LS', 5);
      const newRole = p.newRole ?? row.role;
      await client.query(`CALL public.sp_hq_dieu_chuyen_nhan_vien($1,$2,$3,$4::timestamp,$5)`, [
        p.staffId, p.toBranchId, newRole, effective, historyId,
      ]);
      const eff = await client.query<{ ts: string }>(
        `SELECT TO_CHAR(NgayBatDau, ${SQL_TS_FMT}) AS ts FROM LICH_SU_CONG_TAC WHERE MaLichSu = $1`,
        [historyId],
      );
      return {
        historyId,
        fromBranchId: row.branch,
        fullName: row.name,
        newRole,
        effectiveAt: eff.rows[0]?.ts ?? '',
        monthlyAfter: usedCount + 1,
      };
    });
  },

  // --------------------------------------------------------------------------
  // hq-payroll-commission
  // --------------------------------------------------------------------------
  async payrollSummary(q: {
    from: string; to: string; daysInMonth: number; rate: number; branchId: string; role: string;
    search?: string | undefined; page: number; pageSize: number;
  }): Promise<{
    rows: Array<Omit<HqPayrollStaffRowDto, 'allocations'>>;
    total: number;
    kpis: { totalBase: number; totalCommission: number; staffCount: number; sessions: number };
  }> {
    const params: unknown[] = [q.from, q.to, q.daysInMonth, q.rate];
    const where: string[] = [];
    if (q.branchId !== 'all') {
      params.push(q.branchId);
      where.push(`sp.cur_branch = $${params.length}`);
    }
    const roles = roleFilterValues(q.role);
    if (roles) {
      params.push(roles);
      where.push(`sp.role = ANY($${params.length}::text[])`);
    }
    if (q.search) {
      params.push(`%${q.search.toLowerCase()}%`);
      where.push(`(LOWER(sp.staff_id) LIKE $${params.length} OR LOWER(sp.full_name) LIKE $${params.length})`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const kpiRes = await hqPool.query<{ base: string; comm: string; cnt: string; sess: string }>(
      `${PAYROLL_CTE}
       SELECT COALESCE(SUM(sp.base_salary),0)::text AS base, COALESCE(SUM(sp.commission),0)::text AS comm,
              COUNT(*)::text AS cnt, COALESCE(SUM(sp.sessions_cnt),0)::text AS sess
       FROM staff_pay sp ${whereSql}`,
      params,
    );
    const k = kpiRes.rows[0];
    const total = num(k?.cnt);

    const pageParams = [...params, q.pageSize, (q.page - 1) * q.pageSize];
    const { rows } = await hqPool.query<{
      staffId: string; fullName: string; role: string; curBranch: string; curBranchName: string;
      base: string; sessions: number; commission: string;
    }>(
      `${PAYROLL_CTE}
       SELECT sp.staff_id AS "staffId", sp.full_name AS "fullName", sp.role AS "role",
              sp.cur_branch AS "curBranch", sp.cur_branch_name AS "curBranchName",
              sp.base_salary::text AS "base", sp.sessions_cnt AS "sessions", sp.commission::text AS "commission"
       FROM staff_pay sp ${whereSql}
       ORDER BY (sp.base_salary + sp.commission) DESC, sp.staff_id ASC
       LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
      pageParams,
    );
    return {
      total,
      kpis: { totalBase: num(k?.base), totalCommission: num(k?.comm), staffCount: total, sessions: num(k?.sess) },
      rows: rows.map((r) => ({
        staffId: r.staffId,
        fullName: r.fullName,
        role: r.role,
        currentBranchId: r.curBranch,
        currentBranchName: r.curBranchName,
        baseSalary: num(r.base),
        completedSessions: Number(r.sessions),
        ptCommission: num(r.commission),
        totalIncome: num(r.base) + num(r.commission),
      })),
    };
  },

  async commissionAllocationsForStaff(
    staffIds: string[],
    from: string,
    to: string,
    daysInMonth: number,
    rate: number,
  ): Promise<Map<string, Array<{ branchId: string; branchName: string; sessionsCount: number; commissionAmount: number }>>> {
    const map = new Map<string, Array<{ branchId: string; branchName: string; sessionsCount: number; commissionAmount: number }>>();
    if (staffIds.length === 0) return map;
    const { rows } = await hqPool.query<{ staffId: string; branchId: string; branchName: string; cnt: string }>(
      `${PAYROLL_CTE}
       SELECT ps.MaNhanVien AS "staffId", ps.alloc_branch AS "branchId", cn.TenChiNhanh AS "branchName", COUNT(*)::text AS "cnt"
       FROM paid_sessions ps JOIN CHI_NHANH cn ON cn.MaChiNhanh = ps.alloc_branch
       WHERE ps.MaNhanVien = ANY($5::text[])
       GROUP BY ps.MaNhanVien, ps.alloc_branch, cn.TenChiNhanh
       ORDER BY ps.MaNhanVien, ps.alloc_branch`,
      [from, to, daysInMonth, rate, staffIds],
    );
    for (const r of rows) {
      const list = map.get(r.staffId) ?? [];
      list.push({ branchId: r.branchId, branchName: r.branchName, sessionsCount: num(r.cnt), commissionAmount: num(r.cnt) * rate });
      map.set(r.staffId, list);
    }
    return map;
  },

  async payrollCommissionRecords(q: {
    from: string; to: string; daysInMonth: number; rate: number; branchId: string; trainerSearch?: string | undefined;
    status: string; page: number; pageSize: number;
  }): Promise<{ items: HqPayrollCommissionRecordDto[]; total: number }> {
    const params: unknown[] = [q.from, q.to, q.daysInMonth, q.rate];
    const where: string[] = [];
    if (q.branchId !== 'all') {
      params.push(q.branchId);
      where.push(`s.alloc_branch = $${params.length}`);
    }
    if (q.trainerSearch) {
      params.push(`%${q.trainerSearch.toLowerCase()}%`);
      where.push(`(LOWER(s.MaNhanVien) LIKE $${params.length} OR LOWER(nv.HoTen) LIKE $${params.length})`);
    }
    if (q.status === 'eligible') where.push(`(s.TrangThai = 'Đã hoàn thành' AND s.alloc_branch IS NOT NULL)`);
    if (q.status === 'ineligible') where.push(`NOT (s.TrangThai = 'Đã hoàn thành' AND s.alloc_branch IS NOT NULL)`);
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const from = `FROM sessions s
      JOIN NHAN_VIEN nv ON nv.MaNhanVien = s.MaNhanVien
      JOIN HOI_VIEN hv ON hv.MaHoiVien = s.MaHoiVien
      LEFT JOIN CHI_NHANH cn ON cn.MaChiNhanh = s.alloc_branch ${whereSql}`;
    const total = num((await hqPool.query<{ c: string }>(`${PAYROLL_CTE} SELECT COUNT(*)::text AS c ${from}`, params)).rows[0]?.c);
    const pageParams = [...params, q.pageSize, (q.page - 1) * q.pageSize];
    const { rows } = await hqPool.query<{
      appointmentId: string; trainerId: string; trainerName: string; memberId: string; memberName: string;
      sessionDate: string; startTime: string; endTime: string; status: string; branchId: string | null;
      branchName: string | null; eligible: boolean;
    }>(
      `${PAYROLL_CTE}
       SELECT s.MaLichHen AS "appointmentId", s.MaNhanVien AS "trainerId", nv.HoTen AS "trainerName",
              s.MaHoiVien AS "memberId", hv.HoTen AS "memberName",
              TO_CHAR(s.NgayTap, 'YYYY-MM-DD') AS "sessionDate",
              TO_CHAR(s.BatDau, 'HH24:MI') AS "startTime", TO_CHAR(s.KetThuc, 'HH24:MI') AS "endTime",
              s.TrangThai AS "status", s.alloc_branch AS "branchId", cn.TenChiNhanh AS "branchName",
              (s.TrangThai = 'Đã hoàn thành' AND s.alloc_branch IS NOT NULL) AS "eligible"
       ${from}
       ORDER BY s.NgayTap DESC, s.BatDau DESC, s.MaLichHen DESC
       LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
      pageParams,
    );
    return {
      total,
      items: rows.map((r) => ({
        appointmentId: r.appointmentId,
        trainerId: r.trainerId,
        trainerName: r.trainerName,
        memberId: r.memberId,
        memberName: r.memberName,
        sessionDate: r.sessionDate,
        startTime: r.startTime,
        endTime: r.endTime,
        appointmentStatus: r.status,
        allocatedBranchId: r.branchId ?? '',
        allocatedBranchName: r.branchName ?? '',
        commissionAmount: r.eligible ? q.rate : 0,
        reconcileStatus: r.eligible ? 'Đã đối chiếu' : 'Không tính hoa hồng',
      })),
    };
  },

  async payrollBranchAllocations(q: {
    from: string; to: string; daysInMonth: number; rate: number; branchId: string;
  }): Promise<HqBranchPayrollAllocationDto[]> {
    const params: unknown[] = [q.from, q.to, q.daysInMonth, q.rate];
    let branchFilter = '';
    if (q.branchId !== 'all') {
      params.push(q.branchId);
      branchFilter = `WHERE cn.MaChiNhanh = $${params.length}`;
    }
    const { rows } = await hqPool.query<{
      branchId: string; branchName: string; staffCount: string; base: string; sessions: string;
    }>(
      `${PAYROLL_CTE}
       SELECT cn.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName",
              COALESCE(b.staff_cnt, 0)::text AS "staffCount", COALESCE(b.base, 0)::text AS "base",
              COALESCE(s.cnt, 0)::text AS "sessions"
       FROM CHI_NHANH cn
       LEFT JOIN (SELECT MaChiNhanh, COUNT(DISTINCT MaNhanVien) AS staff_cnt, SUM(amount) AS base
                  FROM base_alloc GROUP BY MaChiNhanh) b ON b.MaChiNhanh = cn.MaChiNhanh
       LEFT JOIN (SELECT alloc_branch AS MaChiNhanh, COUNT(*) AS cnt FROM paid_sessions GROUP BY alloc_branch) s
         ON s.MaChiNhanh = cn.MaChiNhanh
       ${branchFilter}
       ORDER BY cn.MaChiNhanh`,
      params,
    );
    return rows.map((r) => {
      const sessions = num(r.sessions);
      const commission = sessions * q.rate;
      return {
        branchId: r.branchId,
        branchName: r.branchName,
        staffCount: num(r.staffCount),
        allocatedBaseSalary: num(r.base),
        ptSessionsCount: sessions,
        allocatedPtCommission: commission,
        totalBranchPayroll: num(r.base) + commission,
      };
    });
  },

  async payrollStaffDetail(staffId: string, from: string, to: string, daysInMonth: number) {
    const staff = await hqPool.query<{
      staffId: string; fullName: string; role: string; branchId: string; branchName: string; salary: string;
    }>(
      `SELECT nv.MaNhanVien AS "staffId", nv.HoTen AS "fullName", nv.LoaiNhanVien AS "role",
              nv.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName", nv.MucLuongCoBan::text AS "salary"
       FROM NHAN_VIEN nv JOIN CHI_NHANH cn ON cn.MaChiNhanh = nv.MaChiNhanh WHERE nv.MaNhanVien = $1`,
      [staffId],
    );
    const s = staff.rows[0];
    if (!s) return null;
    const hist = await hqPool.query<{
      historyId: string; branchId: string; branchName: string; role: string; startDate: string;
      endDate: string | null; days: number; amount: string;
    }>(
      `${PAYROLL_CTE}
       SELECT ls.MaLichSu AS "historyId", ls.MaChiNhanh AS "branchId", cn.TenChiNhanh AS "branchName",
              ls.ChucVuTaiChiNhanh AS "role",
              TO_CHAR(ls.NgayBatDau, ${SQL_TS_FMT}) AS "startDate", TO_CHAR(ls.NgayKetThuc, ${SQL_TS_FMT}) AS "endDate",
              COALESCE(dd.days, 0)::int AS "days",
              COALESCE(ROUND($5::numeric * dd.days / $3::numeric, 0), 0)::text AS "amount"
       FROM LICH_SU_CONG_TAC ls
       JOIN CHI_NHANH cn ON cn.MaChiNhanh = ls.MaChiNhanh
       LEFT JOIN LATERAL (
         SELECT COUNT(*) AS days FROM days d
         WHERE ls.NgayBatDau::date <= d.day AND (ls.NgayKetThuc IS NULL OR ls.NgayKetThuc::date >= d.day)
           AND ls.MaLichSu = (
             SELECT l.MaLichSu FROM LICH_SU_CONG_TAC l
             WHERE l.MaNhanVien = ls.MaNhanVien AND l.NgayBatDau::date <= d.day
               AND (l.NgayKetThuc IS NULL OR l.NgayKetThuc::date >= d.day)
             ORDER BY l.NgayBatDau DESC LIMIT 1)
       ) dd ON TRUE
       WHERE ls.MaNhanVien = $6
         AND ls.NgayBatDau::date <= $2::date AND (ls.NgayKetThuc IS NULL OR ls.NgayKetThuc::date >= $1::date)
       ORDER BY ls.NgayBatDau ASC`,
      [from, to, daysInMonth, 0, s.salary, staffId],
    );
    return { staff: s, history: hist.rows };
  },

  /** Reference value from the official DB function, used to cross-check the dynamic payroll calculation. */
  async officialMonthlyCommission(month: number, year: number, rate: number): Promise<Map<string, number>> {
    const { rows } = await hqPool.query<{ staffId: string; total: string }>(
      `SELECT MaNhanVien AS "staffId", SUM(TongHoaHong)::text AS "total" FROM fn_tinh_hoa_hong_pt_thang($1, $2, $3) GROUP BY MaNhanVien`,
      [month, year, rate],
    );
    return new Map(rows.map((r) => [r.staffId, num(r.total)]));
  },
};
