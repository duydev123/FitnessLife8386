import { dbPool } from '../../config/database.js';
import type {
  BranchOverviewReport,
  HqOverviewReport,
  MonthlyCheckinStat,
  MonthlyRevenueStat,
} from './reports.types.js';

function normalizeMonthParam(val?: string): string | undefined {
  if (!val) return undefined;
  return val.length === 7 ? `${val}-01` : val;
}

function formatMonth(val: Date | string): string {
  if (val instanceof Date) {
    return val.toISOString().slice(0, 7);
  }
  return String(val).slice(0, 7);
}

export const reportsRepository = {
  async getMonthlyCheckins(filter: {
    branchId?: string | undefined;
    fromMonth?: string | undefined;
    toMonth?: string | undefined;
  }): Promise<MonthlyCheckinStat[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`MaChiNhanh = $${params.length}`);
    }
    const from = normalizeMonthParam(filter.fromMonth);
    if (from) {
      params.push(from);
      conditions.push(`Thang >= $${params.length}::date`);
    }
    const to = normalizeMonthParam(filter.toMonth);
    if (to) {
      params.push(to);
      conditions.push(`Thang <= $${params.length}::date`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        Thang AS thang,
        MaChiNhanh AS machinhanh,
        TenChiNhanh AS tenchinhanh,
        SoLuotCheckIn::int AS soluotcheckin,
        SoHoiVienDuyNhat::int AS sohoivienduynhat
      FROM public.mv_thong_ke_checkin_thang
      ${whereClause}
      ORDER BY Thang DESC, MaChiNhanh ASC
    `;

    const result = await dbPool.query<{
      thang: Date | string;
      machinhanh: string;
      tenchinhanh: string;
      soluotcheckin: number;
      sohoivienduynhat: number;
    }>(sql, params);

    return result.rows.map((r) => ({
      thang: formatMonth(r.thang),
      maChiNhanh: r.machinhanh,
      tenChiNhanh: r.tenchinhanh,
      soLuotCheckIn: Number(r.soluotcheckin),
      soHoiVienDuyNhat: Number(r.sohoivienduynhat),
    }));
  },

  async getMonthlyRevenue(filter: {
    branchId?: string | undefined;
    fromMonth?: string | undefined;
    toMonth?: string | undefined;
    kenhLap?: string | undefined;
  }): Promise<MonthlyRevenueStat[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`MaChiNhanh = $${params.length}`);
    }
    if (filter.kenhLap) {
      params.push(filter.kenhLap);
      conditions.push(`KenhLap = $${params.length}`);
    }
    const from = normalizeMonthParam(filter.fromMonth);
    if (from) {
      params.push(from);
      conditions.push(`Thang >= $${params.length}::date`);
    }
    const to = normalizeMonthParam(filter.toMonth);
    if (to) {
      params.push(to);
      conditions.push(`Thang <= $${params.length}::date`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        Thang AS thang,
        MaChiNhanh AS machinhanh,
        TenChiNhanh AS tenchinhanh,
        KenhLap AS kenhlap,
        SoHoaDon::int AS sohoadon,
        TongTienHang::float8 AS tongtienhang,
        TongGiamGia::float8 AS tonggiamgia,
        DoanhThuThucThu::float8 AS doanhthuthucthu
      FROM public.mv_doanh_thu_thang_chinhanh
      ${whereClause}
      ORDER BY Thang DESC, MaChiNhanh ASC, KenhLap ASC
    `;

    const result = await dbPool.query<{
      thang: Date | string;
      machinhanh: string;
      tenchinhanh: string;
      kenhlap: 'Quầy' | 'Online';
      sohoadon: number;
      tongtienhang: number;
      tonggiamgia: number;
      doanhthuthucthu: number;
    }>(sql, params);

    return result.rows.map((r) => ({
      thang: formatMonth(r.thang),
      maChiNhanh: r.machinhanh,
      tenChiNhanh: r.tenchinhanh,
      kenhLap: r.kenhlap,
      soHoaDon: Number(r.sohoadon),
      tongTienHang: Number(r.tongtienhang),
      tongGiamGia: Number(r.tonggiamgia),
      doanhThuThucThu: Number(r.doanhthuthucthu),
    }));
  },

  async getBranchOverview(branchId: string): Promise<BranchOverviewReport | null> {
    const branchRes = await dbPool.query<{
      machinhanh: string;
      tenchinhanh: string;
      trangthai: string;
      giomocua: string;
      giodongcua: string;
      succhua: number;
      active_count: number;
    }>(
      `
      SELECT
        cn.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        cn.TrangThai AS trangthai,
        cn.GioMoCua::text AS giomocua,
        cn.GioDongCua::text AS giodongcua,
        cn.SucChua AS succhua,
        (SELECT COUNT(*)::int FROM public.CHECK_IN_ACTIVE cia WHERE cia.MaChiNhanh = cn.MaChiNhanh) AS active_count
      FROM public.CHI_NHANH cn
      WHERE cn.MaChiNhanh = $1
      `,
      [branchId],
    );

    const branchRow = branchRes.rows[0];
    if (!branchRow) return null;

    const [activeRes, checkinTrendRes, revenueTrendRes, channelRes, kpiRes] = await Promise.all([
      dbPool.query<{
        macheckin: string;
        mahoivien: string;
        hoten: string;
        mahang: string;
        thoigianvao: Date | string;
      }>(
        `
        SELECT
          cia.MaCheckIn AS macheckin,
          cia.MaHoiVien AS mahoivien,
          hv.HoTen AS hoten,
          hv.MaHang AS mahang,
          cia.ThoiGianVao AS thoigianvao
        FROM public.CHECK_IN_ACTIVE cia
        JOIN public.HOI_VIEN hv ON hv.MaHoiVien = cia.MaHoiVien
        WHERE cia.MaChiNhanh = $1
        ORDER BY cia.ThoiGianVao DESC
        LIMIT 10
        `,
        [branchId],
      ),
      dbPool.query<{
        thang: Date | string;
        soluotcheckin: number;
        sohoivienduynhat: number;
      }>(
        `
        SELECT
          Thang AS thang,
          SoLuotCheckIn::int AS soluotcheckin,
          SoHoiVienDuyNhat::int AS sohoivienduynhat
        FROM public.mv_thong_ke_checkin_thang
        WHERE MaChiNhanh = $1
        ORDER BY Thang DESC
        LIMIT 6
        `,
        [branchId],
      ),
      dbPool.query<{
        thang: Date | string;
        doanhthuthucthu: number;
        sohoadon: number;
      }>(
        `
        SELECT
          Thang AS thang,
          SUM(DoanhThuThucThu)::float8 AS doanhthuthucthu,
          SUM(SoHoaDon)::int AS sohoadon
        FROM public.mv_doanh_thu_thang_chinhanh
        WHERE MaChiNhanh = $1
        GROUP BY Thang
        ORDER BY Thang DESC
        LIMIT 6
        `,
        [branchId],
      ),
      dbPool.query<{
        kenhlap: string;
        doanhthuthucthu: number;
        sohoadon: number;
      }>(
        `
        SELECT
          KenhLap AS kenhlap,
          SUM(DoanhThuThucThu)::float8 AS doanhthuthucthu,
          SUM(SoHoaDon)::int AS sohoadon
        FROM public.mv_doanh_thu_thang_chinhanh
        WHERE MaChiNhanh = $1
          AND Thang = (SELECT MAX(Thang) FROM public.mv_doanh_thu_thang_chinhanh WHERE MaChiNhanh = $1)
        GROUP BY KenhLap
        ORDER BY KenhLap ASC
        `,
        [branchId],
      ),
      dbPool.query<{
        active_memberships: number;
        low_stock_count: number;
      }>(
        `
        SELECT
          (SELECT COUNT(DISTINCT d.MaHoiVien)::int
           FROM public.DANG_KY_GOI d
           WHERE d.TrangThai = 'Đang hiệu lực'
             AND CURRENT_DATE BETWEEN d.NgayBatDau AND d.NgayKetThuc) AS active_memberships,
          (SELECT COUNT(*)::int
           FROM public.TON_KHO tk
           WHERE tk.MaChiNhanh = $1
             AND tk.SoLuongTon <= tk.NguongCanhBao) AS low_stock_count
        `,
        [branchId],
      ),
    ]);

    const latestCheckinMonth = checkinTrendRes.rows[0];
    const latestRevenueMonth = revenueTrendRes.rows[0];
    const sucChua = Number(branchRow.succhua);
    const activeCheckins = Number(branchRow.active_count);

    return {
      branch: {
        maChiNhanh: branchRow.machinhanh,
        tenChiNhanh: branchRow.tenchinhanh,
        trangThai: branchRow.trangthai,
        gioMoCua: branchRow.giomocua,
        gioDongCua: branchRow.giodongcua,
        sucChua,
        activeCheckins,
        occupancyRate: sucChua > 0 ? Math.round((activeCheckins / sucChua) * 1000) / 10 : 0,
      },
      kpis: {
        monthlyCheckins: Number(latestCheckinMonth?.soluotcheckin ?? 0),
        uniqueMembersThisMonth: Number(latestCheckinMonth?.sohoivienduynhat ?? 0),
        monthlyRevenue: Number(latestRevenueMonth?.doanhthuthucthu ?? 0),
        activeMemberships: Number(kpiRes.rows[0]?.active_memberships ?? 0),
        lowStockCount: Number(kpiRes.rows[0]?.low_stock_count ?? 0),
      },
      activeCheckins: activeRes.rows.map((r) => ({
        maCheckIn: r.macheckin,
        maHoiVien: r.mahoivien,
        hoTen: r.hoten,
        maHang: r.mahang,
        thoiGianVao: r.thoigianvao instanceof Date ? r.thoigianvao.toISOString() : String(r.thoigianvao),
      })),
      checkinTrend: [...checkinTrendRes.rows].reverse().map((r) => ({
        thang: formatMonth(r.thang),
        soLuotCheckIn: Number(r.soluotcheckin),
        soHoiVienDuyNhat: Number(r.sohoivienduynhat),
      })),
      revenueTrend: [...revenueTrendRes.rows].reverse().map((r) => ({
        thang: formatMonth(r.thang),
        doanhThuThucThu: Number(r.doanhthuthucthu),
        soHoaDon: Number(r.sohoadon),
      })),
      channelSplit: channelRes.rows.map((r) => ({
        kenhLap: r.kenhlap,
        doanhThuThucThu: Number(r.doanhthuthucthu),
        soHoaDon: Number(r.sohoadon),
      })),
    };
  },

  async getHqOverview(): Promise<HqOverviewReport> {
    const [branchesRes, checkinMonthlyRes, revenueMonthlyRes, channelRes, totalMembersRes] =
      await Promise.all([
        dbPool.query<{
          machinhanh: string;
          tenchinhanh: string;
          trangthai: string;
          succhua: number;
          active_count: number;
          monthly_checkins: number;
          monthly_revenue: number;
        }>(`
          WITH latest_ci AS (
            SELECT MaChiNhanh, SoLuotCheckIn
            FROM public.mv_thong_ke_checkin_thang
            WHERE Thang = (SELECT MAX(Thang) FROM public.mv_thong_ke_checkin_thang)
          ),
          latest_rev AS (
            SELECT MaChiNhanh, SUM(DoanhThuThucThu)::float8 AS revenue
            FROM public.mv_doanh_thu_thang_chinhanh
            WHERE Thang = (SELECT MAX(Thang) FROM public.mv_doanh_thu_thang_chinhanh)
            GROUP BY MaChiNhanh
          ),
          active_occ AS (
            SELECT MaChiNhanh, COUNT(*)::int AS cnt
            FROM public.CHECK_IN_ACTIVE
            GROUP BY MaChiNhanh
          )
          SELECT
            cn.MaChiNhanh AS machinhanh,
            cn.TenChiNhanh AS tenchinhanh,
            cn.TrangThai AS trangthai,
            cn.SucChua AS succhua,
            COALESCE(ao.cnt, 0)::int AS active_count,
            COALESCE(lci.SoLuotCheckIn, 0)::int AS monthly_checkins,
            COALESCE(lrv.revenue, 0)::float8 AS monthly_revenue
          FROM public.CHI_NHANH cn
          LEFT JOIN active_occ ao ON ao.MaChiNhanh = cn.MaChiNhanh
          LEFT JOIN latest_ci lci ON lci.MaChiNhanh = cn.MaChiNhanh
          LEFT JOIN latest_rev lrv ON lrv.MaChiNhanh = cn.MaChiNhanh
          ORDER BY monthly_revenue DESC, cn.MaChiNhanh ASC
        `),
        dbPool.query<{ thang: Date | string; total_checkins: number }>(`
          SELECT Thang AS thang, SUM(SoLuotCheckIn)::int AS total_checkins
          FROM public.mv_thong_ke_checkin_thang
          GROUP BY Thang
          ORDER BY Thang DESC
          LIMIT 6
        `),
        dbPool.query<{ thang: Date | string; total_revenue: number }>(`
          SELECT Thang AS thang, SUM(DoanhThuThucThu)::float8 AS total_revenue
          FROM public.mv_doanh_thu_thang_chinhanh
          GROUP BY Thang
          ORDER BY Thang DESC
          LIMIT 6
        `),
        dbPool.query<{ kenhlap: string; doanh_thu: number; so_hoa_don: number }>(`
          SELECT
            KenhLap AS kenhlap,
            SUM(DoanhThuThucThu)::float8 AS doanh_thu,
            SUM(SoHoaDon)::int AS so_hoa_don
          FROM public.mv_doanh_thu_thang_chinhanh
          WHERE Thang = (SELECT MAX(Thang) FROM public.mv_doanh_thu_thang_chinhanh)
          GROUP BY KenhLap
          ORDER BY KenhLap ASC
        `),
        dbPool.query<{ total_members: number }>('SELECT COUNT(*)::int AS total_members FROM public.HOI_VIEN'),
      ]);

    const branchLeaderboard = branchesRes.rows.map((r) => {
      const sucChua = Number(r.succhua);
      const activeCheckins = Number(r.active_count);
      return {
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        trangThai: r.trangthai,
        sucChua,
        activeCheckins,
        occupancyRate: sucChua > 0 ? Math.round((activeCheckins / sucChua) * 1000) / 10 : 0,
        monthlyCheckins: Number(r.monthly_checkins),
        monthlyRevenue: Number(r.monthly_revenue),
      };
    });

    const totalCapacity = branchLeaderboard.reduce((acc, b) => acc + b.sucChua, 0);
    const totalActiveOccupancy = branchLeaderboard.reduce((acc, b) => acc + b.activeCheckins, 0);
    const monthlyCheckins = branchLeaderboard.reduce((acc, b) => acc + b.monthlyCheckins, 0);
    const monthlyRevenue = branchLeaderboard.reduce((acc, b) => acc + b.monthlyRevenue, 0);

    const revByMonth = new Map(
      revenueMonthlyRes.rows.map((r) => [formatMonth(r.thang), Number(r.total_revenue)]),
    );
    const monthlyTrend = [...checkinMonthlyRes.rows].reverse().map((r) => {
      const thang = formatMonth(r.thang);
      return {
        thang,
        soLuotCheckIn: Number(r.total_checkins),
        doanhThuThucThu: revByMonth.get(thang) ?? 0,
      };
    });

    return {
      kpis: {
        totalBranches: branchLeaderboard.length,
        activeBranches: branchLeaderboard.filter((b) => b.trangThai === 'Đang hoạt động').length,
        totalActiveOccupancy,
        totalCapacity,
        systemOccupancyRate:
          totalCapacity > 0 ? Math.round((totalActiveOccupancy / totalCapacity) * 1000) / 10 : 0,
        monthlyCheckins,
        monthlyRevenue,
        totalMembers: Number(totalMembersRes.rows[0]?.total_members ?? 0),
      },
      branchLeaderboard,
      monthlyTrend,
      channelSplit: channelRes.rows.map((r) => ({
        kenhLap: r.kenhlap,
        doanhThuThucThu: Number(r.doanh_thu),
        soHoaDon: Number(r.so_hoa_don),
      })),
    };
  },

  async refreshMaterializedViews(): Promise<void> {
    await dbPool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_thong_ke_checkin_thang');
    await dbPool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_doanh_thu_thang_chinhanh');
  },
};

