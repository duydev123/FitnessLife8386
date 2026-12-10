import { dbPool } from '../../config/database.js';
import type {
  BranchInfoDto,
  CheckinStatusFilter,
  DailyRevenuePointDto,
  HourlyOccupancyPointDto,
  MonthlyCheckinRowDto,
  MonthlyRevenueRowDto,
  TodayCheckinRowDto,
} from './reports.types.js';

export const reportsRepository = {
  async findBranchById(branchId: string): Promise<BranchInfoDto | null> {
    const result = await dbPool.query<BranchInfoDto>(
      `
      SELECT
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        DiaChi AS "address",
        TrangThai AS "status",
        TO_CHAR(GioMoCua, 'HH24:MI') AS "openTime",
        TO_CHAR(GioDongCua, 'HH24:MI') AS "closeTime",
        SucChua AS "capacity"
      FROM CHI_NHANH
      WHERE MaChiNhanh = $1
      `,
      [branchId],
    );
    return result.rows[0] ?? null;
  },

  async getRevenueTotal(branchId: string, fromDate: string, toDate: string): Promise<number> {
    const result = await dbPool.query<{ total: string }>(
      `
      SELECT COALESCE(SUM(ThanhTien), 0)::text AS total
      FROM HOA_DON
      WHERE MaChiNhanh = $1
        AND TrangThai = 'Đã thanh toán'
        AND NgayLap >= $2::date
        AND NgayLap < ($3::date + INTERVAL '1 day')
      `,
      [branchId, fromDate, toDate],
    );
    return Number(result.rows[0]?.total ?? 0);
  },

  async getDailyRevenue(
    branchId: string,
    fromDate: string,
    toDate: string,
  ): Promise<DailyRevenuePointDto[]> {
    const result = await dbPool.query<{ date: string; label: string; revenue: string }>(
      `
      WITH days AS (
        SELECT generate_series($2::date, $3::date, INTERVAL '1 day')::date AS d
      ),
      daily AS (
        SELECT
          NgayLap::date AS d,
          COALESCE(SUM(ThanhTien), 0) AS revenue
        FROM HOA_DON
        WHERE MaChiNhanh = $1
          AND TrangThai = 'Đã thanh toán'
          AND NgayLap >= $2::date
          AND NgayLap < ($3::date + INTERVAL '1 day')
        GROUP BY NgayLap::date
      )
      SELECT
        TO_CHAR(days.d, 'YYYY-MM-DD') AS "date",
        TO_CHAR(days.d, 'DD/MM') AS "label",
        COALESCE(daily.revenue, 0)::text AS "revenue"
      FROM days
      LEFT JOIN daily ON daily.d = days.d
      ORDER BY days.d ASC
      `,
      [branchId, fromDate, toDate],
    );

    return result.rows.map((row) => ({
      date: row.date,
      label: row.label,
      revenue: Number(row.revenue),
    }));
  },

  async getTodayCheckinCount(branchId: string): Promise<number> {
    const result = await dbPool.query<{ count: string }>(
      `
      SELECT COUNT(*)::text AS count
      FROM CHECK_IN
      WHERE MaChiNhanh = $1
        AND ThoiGianVao >= CURRENT_DATE
        AND ThoiGianVao < CURRENT_DATE + INTERVAL '1 day'
      `,
      [branchId],
    );
    return Number(result.rows[0]?.count ?? 0);
  },

  async getCurrentlyTrainingCount(branchId: string): Promise<number> {
    const result = await dbPool.query<{ count: string }>(
      `
      SELECT COUNT(*)::text AS count
      FROM CHECK_IN_ACTIVE
      WHERE MaChiNhanh = $1
      `,
      [branchId],
    );
    return Number(result.rows[0]?.count ?? 0);
  },

  async getHourlyOccupancyToday(
    branchId: string,
    openHour: number,
    closeHour: number,
    capacity: number,
  ): Promise<{
    date: string;
    dateLabel: string;
    asOfTime: string;
    points: HourlyOccupancyPointDto[];
  }> {
    const result = await dbPool.query<{
      today_date: string;
      today_label: string;
      as_of_time: string;
      hour_label: string;
      active_count: string;
    }>(
      `
      WITH meta AS (
        SELECT
          CURRENT_DATE AS d,
          CURRENT_TIMESTAMP AS now_ts,
          LEAST(EXTRACT(HOUR FROM CURRENT_TIMESTAMP)::int, $3::int) AS max_hour
      ),
      slots AS (
        SELECT
          m.d,
          m.now_ts,
          gs.h,
          (m.d + make_interval(hours => gs.h)) AS slot_ts
        FROM meta m
        CROSS JOIN LATERAL generate_series($2::int, GREATEST($2::int, m.max_hour)) AS gs(h)
        WHERE gs.h <= m.max_hour
      ),
      today_ci AS (
        SELECT ThoiGianVao, ThoiGianRa
        FROM CHECK_IN
        WHERE MaChiNhanh = $1
          AND ThoiGianVao >= CURRENT_DATE
          AND ThoiGianVao < CURRENT_DATE + INTERVAL '1 day'
      )
      SELECT
        TO_CHAR(s.d, 'YYYY-MM-DD') AS today_date,
        TO_CHAR(s.d, 'DD/MM') AS today_label,
        TO_CHAR(s.now_ts, 'HH24:MI') AS as_of_time,
        LPAD(s.h::text, 2, '0') || ':00' AS hour_label,
        (
          SELECT COUNT(*)
          FROM today_ci ci
          WHERE ci.ThoiGianVao <= s.slot_ts
            AND (ci.ThoiGianRa IS NULL OR ci.ThoiGianRa > s.slot_ts)
        )::text AS active_count
      FROM slots s
      ORDER BY s.h ASC
      `,
      [branchId, openHour, closeHour],
    );

    const first = result.rows[0];
    if (!first) {
      const nowMeta = await dbPool.query<{ d: string; lbl: string; tm: string }>(
        `SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS d, TO_CHAR(CURRENT_DATE, 'DD/MM') AS lbl, TO_CHAR(CURRENT_TIMESTAMP, 'HH24:MI') AS tm`,
      );
      const row = nowMeta.rows[0];
      return {
        date: row?.d ?? new Date().toISOString().slice(0, 10),
        dateLabel: row?.lbl ?? '',
        asOfTime: row?.tm ?? '00:00',
        points: [],
      };
    }

    const safeCapacity = Math.max(1, capacity);
    return {
      date: first.today_date,
      dateLabel: first.today_label,
      asOfTime: first.as_of_time,
      points: result.rows.map((r) => {
        const activeCount = Number(r.active_count);
        return {
          hour: r.hour_label,
          activeCount,
          occupancyPct: Math.min(100, Math.round((activeCount / safeCapacity) * 100)),
        };
      }),
    };
  },

  async listTodayCheckins(params: {
    branchId: string;
    search?: string | undefined;
    status: CheckinStatusFilter;
    page: number;
    pageSize: number;
  }): Promise<{ items: TodayCheckinRowDto[]; total: number }> {
    const conditions: string[] = [
      'ci.MaChiNhanh = $1',
      'ci.ThoiGianVao >= CURRENT_DATE',
      "ci.ThoiGianVao < CURRENT_DATE + INTERVAL '1 day'",
    ];
    const values: unknown[] = [params.branchId];

    if (params.status === 'active') {
      conditions.push('ci.ThoiGianRa IS NULL');
    } else if (params.status === 'completed') {
      conditions.push('ci.ThoiGianRa IS NOT NULL');
    }

    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(`(ci.MaHoiVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx})`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await dbPool.query<{ total: string }>(
      `
      SELECT COUNT(*)::text AS total
      FROM CHECK_IN ci
      JOIN HOI_VIEN hv ON hv.MaHoiVien = ci.MaHoiVien
      WHERE ${whereClause}
      `,
      values,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataResult = await dbPool.query<{
      checkInId: string;
      memberId: string;
      fullName: string;
      tierName: string;
      checkInTime: Date;
      checkOutTime: Date | null;
      durationMinutes: string;
      status: 'active' | 'completed';
    }>(
      `
      SELECT
        ci.MaCheckIn AS "checkInId",
        ci.MaHoiVien AS "memberId",
        hv.HoTen AS "fullName",
        COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS "tierName",
        ci.ThoiGianVao AS "checkInTime",
        ci.ThoiGianRa AS "checkOutTime",
        GREATEST(
          0,
          FLOOR(EXTRACT(EPOCH FROM (COALESCE(ci.ThoiGianRa, CURRENT_TIMESTAMP) - ci.ThoiGianVao)) / 60)
        )::text AS "durationMinutes",
        CASE WHEN ci.ThoiGianRa IS NULL THEN 'active' ELSE 'completed' END AS "status"
      FROM CHECK_IN ci
      JOIN HOI_VIEN hv ON hv.MaHoiVien = ci.MaHoiVien
      LEFT JOIN HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
      WHERE ${whereClause}
      ORDER BY ci.ThoiGianVao DESC, ci.MaCheckIn DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataResult.rows.map((row) => ({
        checkInId: row.checkInId,
        memberId: row.memberId,
        fullName: row.fullName,
        tierName: row.tierName,
        checkInTime: row.checkInTime.toISOString(),
        checkOutTime: row.checkOutTime ? row.checkOutTime.toISOString() : null,
        durationMinutes: Number(row.durationMinutes),
        status: row.status,
      })),
    };
  },

  async listMonthlyRevenue(params: {
    branchId?: string | undefined;
    year?: number | undefined;
  }): Promise<MonthlyRevenueRowDto[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (params.branchId) {
      values.push(params.branchId);
      conditions.push(`MaChiNhanh = $${values.length}`);
    }
    if (params.year) {
      values.push(params.year);
      conditions.push(`EXTRACT(YEAR FROM Thang) = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await dbPool.query<{
      month: string;
      branchId: string;
      branchName: string;
      channel: string;
      invoiceCount: string;
      grossAmount: string;
      discountAmount: string;
      netRevenue: string;
    }>(
      `
      SELECT
        TO_CHAR(Thang, 'YYYY-MM-DD') AS "month",
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        KenhLap AS "channel",
        SoHoaDon::text AS "invoiceCount",
        TongTienHang::text AS "grossAmount",
        TongGiamGia::text AS "discountAmount",
        DoanhThuThucThu::text AS "netRevenue"
      FROM mv_doanh_thu_thang_chinhanh
      ${whereClause}
      ORDER BY Thang DESC, MaChiNhanh ASC, KenhLap ASC
      `,
      values,
    );

    return result.rows.map((r) => ({
      month: r.month,
      branchId: r.branchId,
      branchName: r.branchName,
      channel: r.channel,
      invoiceCount: Number(r.invoiceCount),
      grossAmount: Number(r.grossAmount),
      discountAmount: Number(r.discountAmount),
      netRevenue: Number(r.netRevenue),
    }));
  },

  async listMonthlyCheckins(params: {
    branchId?: string | undefined;
    year?: number | undefined;
  }): Promise<MonthlyCheckinRowDto[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (params.branchId) {
      values.push(params.branchId);
      conditions.push(`MaChiNhanh = $${values.length}`);
    }
    if (params.year) {
      values.push(params.year);
      conditions.push(`EXTRACT(YEAR FROM Thang) = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await dbPool.query<{
      month: string;
      branchId: string;
      branchName: string;
      checkinCount: string;
      uniqueMemberCount: string;
    }>(
      `
      SELECT
        TO_CHAR(Thang, 'YYYY-MM-DD') AS "month",
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        SoLuotCheckIn::text AS "checkinCount",
        SoHoiVienDuyNhat::text AS "uniqueMemberCount"
      FROM mv_thong_ke_checkin_thang
      ${whereClause}
      ORDER BY Thang DESC, MaChiNhanh ASC
      `,
      values,
    );

    return result.rows.map((r) => ({
      month: r.month,
      branchId: r.branchId,
      branchName: r.branchName,
      checkinCount: Number(r.checkinCount),
      uniqueMemberCount: Number(r.uniqueMemberCount),
    }));
  },
};
