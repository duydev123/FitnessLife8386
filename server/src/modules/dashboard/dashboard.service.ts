import { dbPool } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';

export const dashboardService = {
  async getBranchOverview(
    branchId: string,
    options: {
      date?: string | undefined;
      occupancyDate?: string | undefined;
      revenueFrom?: string | undefined;
      revenueTo?: string | undefined;
    } = {},
  ) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const targetDate = options.date ?? new Date().toISOString().slice(0, 10);
    const occupancyDate = options.occupancyDate ?? targetDate;
    const revenueFrom = options.revenueFrom ?? `${targetDate.slice(0, 7)}-01`;
    const revenueTo = options.revenueTo ?? targetDate;
    if (revenueFrom > revenueTo) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Ngày kết thúc doanh thu phải bằng hoặc sau ngày bắt đầu');
    }

    const { rows: revenueSeries } = await dbPool.query(
      `SELECT days.report_date AS date,
              COALESCE(SUM(hd.ThanhTien), 0) AS revenue
       FROM generate_series($2::date, $3::date, INTERVAL '1 day')
            AS days(report_date)
       LEFT JOIN HOA_DON hd
         ON hd.MaChiNhanh = $1
        AND hd.TrangThai = 'Đã thanh toán'
        AND hd.NgayLap >= days.report_date
        AND hd.NgayLap < (days.report_date + INTERVAL '1 day')
       GROUP BY days.report_date
       ORDER BY days.report_date ASC`,
      [branchId, revenueFrom, revenueTo],
    );

    const { rows: branchRows } = await dbPool.query<{ maxCapacity: number | string }>(
      `SELECT SucChua AS "maxCapacity"
       FROM CHI_NHANH
       WHERE MaChiNhanh = $1`,
      [branchId],
    );
    const branchInfo = branchRows[0];
    if (!branchInfo) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', 'Không tìm thấy chi nhánh');
    }
    const maxCapacity = Number(branchInfo.maxCapacity);

    const { rows: hourlyOccupancy } = await dbPool.query<{
      hourSlot: number;
      activeMembers: number | string;
    }>(
      `SELECT slots.hour_slot AS "hourSlot",
              COUNT(DISTINCT ci.MaHoiVien) AS "activeMembers"
       FROM generate_series(0, 23) AS slots(hour_slot)
       LEFT JOIN CHECK_IN ci
         ON ci.MaChiNhanh = $1
        AND ci.ThoiGianVao <= ($2::date + slots.hour_slot * INTERVAL '1 hour')
        AND (ci.ThoiGianRa IS NULL
             OR ci.ThoiGianRa > ($2::date + slots.hour_slot * INTERVAL '1 hour'))
       GROUP BY slots.hour_slot
       ORDER BY slots.hour_slot ASC`,
      [branchId, occupancyDate],
    );

    const occupancyWithRate = hourlyOccupancy.map((row) => ({
      hourSlot: `${String(row.hourSlot).padStart(2, '0')}:00`,
      activeMembers: Number(row.activeMembers),
      maxCapacity,
      occupancyRate: Number(((Number(row.activeMembers) / maxCapacity) * 100).toFixed(1)),
    }));

    const { rows: checkInsToday } = await dbPool.query(
      `SELECT c.MaCheckIn, c.MaHoiVien, hv.HoTen, COALESCE(hh.TenHang, 'Chưa xếp hạng') AS "TenHang",
              c.ThoiGianVao, c.ThoiGianRa
       FROM CHECK_IN c
       JOIN HOI_VIEN hv ON hv.MaHoiVien = c.MaHoiVien
       LEFT JOIN HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
       WHERE c.MaChiNhanh = $1 AND DATE(c.ThoiGianVao) = $2::date
       ORDER BY c.ThoiGianVao DESC
       LIMIT 200`,
      [branchId, targetDate],
    );
    const { rows: activeRows } = await dbPool.query<{ currentActiveMembers: number | string }>(
      `SELECT COUNT(DISTINCT MaHoiVien) AS "currentActiveMembers"
       FROM CHECK_IN
       WHERE MaChiNhanh = $1
         AND ThoiGianRa IS NULL
         AND ThoiGianVao <= CURRENT_TIMESTAMP`,
      [branchId],
    );

    return {
      branchId,
      date: targetDate,
      occupancyDate,
      maxCapacity,
      currentActiveMembers: Number(activeRows[0]?.currentActiveMembers ?? 0),
      revenueSeries,
      hourlyOccupancy: occupancyWithRate,
      checkInsToday,
    };
  },
};
