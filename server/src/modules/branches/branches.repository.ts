import { dbPool } from '../../config/database.js';
import type {
  BranchDto,
  BranchOperationsSummaryDto,
  BranchServiceItemDto,
  BranchServiceStatus,
  MemberCareRowDto,
  TrainerPerformanceRowDto,
  TrainerWorkHistoryItemDto,
} from './branches.types.js';

export const branchesRepository = {
  async getOperationsSummary(params: {
    branchId: string;
    expiringDays: number;
    inactiveDays: number;
  }): Promise<BranchOperationsSummaryDto | null> {
    const branchRes = await dbPool.query<{ branchId: string; branchName: string }>(
      `SELECT MaChiNhanh AS "branchId", TenChiNhanh AS "branchName" FROM CHI_NHANH WHERE MaChiNhanh = $1`,
      [params.branchId],
    );
    const branch = branchRes.rows[0];
    if (!branch) return null;

    const [svcRes, expRes, inactRes, ptRes] = await Promise.all([
      dbPool.query<{ active: string; total: string }>(
        `
        SELECT
          COUNT(*) FILTER (WHERE COALESCE(dv.TrangThai, 'Đang hoạt động') = 'Đang hoạt động')::text AS active,
          COUNT(*)::text AS total
        FROM public.GOI_DICH_VU g
        LEFT JOIN public.DICH_VU_CHI_NHANH dv
          ON dv.MaGoi = g.MaGoi AND dv.MaChiNhanh = $1
        `,
        [params.branchId],
      ),
      dbPool.query<{ total: string }>(
        `
        SELECT COUNT(DISTINCT d.MaHoiVien)::text AS total
        FROM public.DANG_KY_GOI d
        JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
        WHERE hd.MaChiNhanh = $1
          AND d.TrangThai = 'Đang hiệu lực'
          AND d.NgayKetThuc >= CURRENT_DATE
          AND d.NgayKetThuc <= CURRENT_DATE + make_interval(days => $2)
        `,
        [params.branchId, params.expiringDays],
      ),
      dbPool.query<{ total: string }>(
        `
        WITH active_branch_members AS (
          SELECT DISTINCT d.MaHoiVien
          FROM public.DANG_KY_GOI d
          JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
          WHERE hd.MaChiNhanh = $1
            AND d.TrangThai = 'Đang hiệu lực'
            AND d.NgayKetThuc >= CURRENT_DATE
        ),
        last_ci AS (
          SELECT MaHoiVien, MAX(ThoiGianVao) AS last_in
          FROM public.CHECK_IN
          GROUP BY MaHoiVien
        )
        SELECT COUNT(*)::text AS total
        FROM active_branch_members abm
        LEFT JOIN last_ci lc ON lc.MaHoiVien = abm.MaHoiVien
        WHERE lc.last_in IS NULL
           OR lc.last_in < CURRENT_TIMESTAMP - make_interval(days => $2)
        `,
        [params.branchId, params.inactiveDays],
      ),
      dbPool.query<{ total: string }>(
        `
        SELECT COUNT(*)::text AS total
        FROM public.NHAN_VIEN
        WHERE MaChiNhanh = $1
          AND LoaiNhanVien = 'HLV'
        `,
        [params.branchId],
      ),
    ]);

    return {
      branchId: branch.branchId,
      branchName: branch.branchName,
      activeServicesCount: Number(svcRes.rows[0]?.active ?? 0),
      totalServicesCount: Number(svcRes.rows[0]?.total ?? 0),
      expiringMembersCount: Number(expRes.rows[0]?.total ?? 0),
      inactiveMembersCount: Number(inactRes.rows[0]?.total ?? 0),
      trainersCount: Number(ptRes.rows[0]?.total ?? 0),
    };
  },

  async listExpiringMembers(params: {
    branchId: string;
    search?: string | undefined;
    days: number;
    page: number;
    pageSize: number;
  }): Promise<{ items: MemberCareRowDto[]; total: number }> {
    const conditions: string[] = [
      'hd.MaChiNhanh = $1',
      "d.TrangThai = 'Đang hiệu lực'",
      'd.NgayKetThuc >= CURRENT_DATE',
      'd.NgayKetThuc <= CURRENT_DATE + make_interval(days => $2)',
    ];
    const values: unknown[] = [params.branchId, params.days];

    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(`(hv.MaHoiVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SDT ILIKE $${idx})`);
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await dbPool.query<{ total: string }>(
      `
      SELECT COUNT(*)::text AS total
      FROM public.DANG_KY_GOI d
      JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = d.MaHoiVien
      WHERE ${whereClause}
      `,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      subscriptionId: string;
      memberId: string;
      fullName: string;
      phone: string;
      email: string;
      tierName: string;
      packageName: string;
      expiryDate: string;
      daysRemaining: number;
      lastCheckInAt: Date | null;
      daysSinceLastCheckIn: number | null;
    }>(
      `
      SELECT
        d.MaDangKy AS "subscriptionId",
        hv.MaHoiVien AS "memberId",
        hv.HoTen AS "fullName",
        hv.SDT AS "phone",
        hv.Email AS "email",
        COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS "tierName",
        g.TenGoi AS "packageName",
        TO_CHAR(d.NgayKetThuc, 'YYYY-MM-DD') AS "expiryDate",
        (d.NgayKetThuc - CURRENT_DATE)::int AS "daysRemaining",
        lc.last_in AS "lastCheckInAt",
        CASE
          WHEN lc.last_in IS NULL THEN NULL
          ELSE GREATEST(0, (CURRENT_DATE - lc.last_in::date))::int
        END AS "daysSinceLastCheckIn"
      FROM public.DANG_KY_GOI d
      JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = d.MaHoiVien
      LEFT JOIN public.HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
      JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
      LEFT JOIN LATERAL (
        SELECT MAX(ci.ThoiGianVao) AS last_in
        FROM public.CHECK_IN ci
        WHERE ci.MaHoiVien = hv.MaHoiVien
      ) lc ON TRUE
      WHERE ${whereClause}
      ORDER BY d.NgayKetThuc ASC, d.MaDangKy ASC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataRes.rows.map((r) => ({
        subscriptionId: r.subscriptionId,
        memberId: r.memberId,
        fullName: r.fullName,
        phone: r.phone,
        email: r.email,
        tierName: r.tierName,
        packageName: r.packageName,
        expiryDate: r.expiryDate,
        daysRemaining: r.daysRemaining,
        lastCheckInAt: r.lastCheckInAt ? r.lastCheckInAt.toISOString() : null,
        daysSinceLastCheckIn: r.daysSinceLastCheckIn,
      })),
    };
  },

  async listInactiveMembers(params: {
    branchId: string;
    search?: string | undefined;
    inactiveDays: number;
    page: number;
    pageSize: number;
  }): Promise<{ items: MemberCareRowDto[]; total: number }> {
    const searchConditions: string[] = [];
    const values: unknown[] = [params.branchId, params.inactiveDays];

    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      searchConditions.push(
        `AND (hv.MaHoiVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SDT ILIKE $${idx})`,
      );
    }

    const extraSearch = searchConditions.join(' ');

    const baseCte = `
      WITH latest_active_sub AS (
        SELECT DISTINCT ON (d.MaHoiVien)
          d.MaDangKy,
          d.MaHoiVien,
          d.MaGoi,
          d.NgayKetThuc
        FROM public.DANG_KY_GOI d
        JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
        WHERE hd.MaChiNhanh = $1
          AND d.TrangThai = 'Đang hiệu lực'
          AND d.NgayKetThuc >= CURRENT_DATE
        ORDER BY d.MaHoiVien, d.NgayKetThuc DESC
      ),
      filtered AS (
        SELECT
          las.MaDangKy AS "subscriptionId",
          hv.MaHoiVien AS "memberId",
          hv.HoTen AS "fullName",
          hv.SDT AS "phone",
          hv.Email AS "email",
          hhv.TenHang AS "tierName",
          g.TenGoi AS "packageName",
          TO_CHAR(las.NgayKetThuc, 'YYYY-MM-DD') AS "expiryDate",
          (las.NgayKetThuc - CURRENT_DATE)::int AS "daysRemaining",
          lc.last_in AS "lastCheckInAt",
          CASE
            WHEN lc.last_in IS NULL THEN NULL
            ELSE GREATEST(0, (CURRENT_DATE - lc.last_in::date))::int
          END AS "daysSinceLastCheckIn"
        FROM latest_active_sub las
        JOIN public.HOI_VIEN hv ON hv.MaHoiVien = las.MaHoiVien
        LEFT JOIN public.HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
        JOIN public.GOI_DICH_VU g ON g.MaGoi = las.MaGoi
        LEFT JOIN LATERAL (
          SELECT MAX(ci.ThoiGianVao) AS last_in
          FROM public.CHECK_IN ci
          WHERE ci.MaHoiVien = hv.MaHoiVien
        ) lc ON TRUE
        WHERE (lc.last_in IS NULL OR lc.last_in < CURRENT_TIMESTAMP - make_interval(days => $2))
        ${extraSearch}
      )
    `;

    const countRes = await dbPool.query<{ total: string }>(
      `${baseCte} SELECT COUNT(*)::text AS total FROM filtered`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      subscriptionId: string;
      memberId: string;
      fullName: string;
      phone: string;
      email: string;
      tierName: string;
      packageName: string;
      expiryDate: string;
      daysRemaining: number;
      lastCheckInAt: Date | null;
      daysSinceLastCheckIn: number | null;
    }>(
      `
      ${baseCte}
      SELECT *
      FROM filtered
      ORDER BY "lastCheckInAt" ASC NULLS FIRST, "memberId" ASC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataRes.rows.map((r) => ({
        subscriptionId: r.subscriptionId,
        memberId: r.memberId,
        fullName: r.fullName,
        phone: r.phone,
        email: r.email,
        tierName: r.tierName,
        packageName: r.packageName,
        expiryDate: r.expiryDate,
        daysRemaining: r.daysRemaining,
        lastCheckInAt: r.lastCheckInAt ? r.lastCheckInAt.toISOString() : null,
        daysSinceLastCheckIn: r.daysSinceLastCheckIn,
      })),
    };
  },

  async listBranchServices(branchId: string): Promise<BranchServiceItemDto[]> {
    const res = await dbPool.query<{
      packageId: string;
      packageName: string;
      category: string;
      durationDays: number | null;
      unitPrice: string;
      ptSessions: number | null;
      status: BranchServiceStatus;
      updatedAt: Date;
    }>(
      `
      SELECT
        g.MaGoi AS "packageId",
        g.TenGoi AS "packageName",
        g.PhanLoaiDichVu AS "category",
        g.ThoiHanSuDung AS "durationDays",
        g.DonGiaNiemYet::text AS "unitPrice",
        g.SoBuoiPT AS "ptSessions",
        COALESCE(dv.TrangThai, 'Đang hoạt động') AS "status",
        COALESCE(dv.NgayCapNhat, CURRENT_TIMESTAMP) AS "updatedAt"
      FROM public.GOI_DICH_VU g
      LEFT JOIN public.DICH_VU_CHI_NHANH dv
        ON dv.MaGoi = g.MaGoi AND dv.MaChiNhanh = $1
      ORDER BY g.PhanLoaiDichVu ASC, g.MaGoi ASC
      `,
      [branchId],
    );

    return res.rows.map((r) => ({
      packageId: r.packageId,
      packageName: r.packageName,
      category: r.category,
      durationDays: r.durationDays,
      unitPrice: Number(r.unitPrice),
      ptSessions: r.ptSessions,
      status: r.status,
      updatedAt: r.updatedAt.toISOString(),
    }));
  },

  async updateBranchServiceStatus(
    branchId: string,
    packageId: string,
    status: BranchServiceStatus,
  ): Promise<void> {
    await dbPool.query(`CALL public.sp_cap_nhat_trang_thai_dich_vu_chi_nhanh($1, $2, $3)`, [
      branchId,
      packageId,
      status,
    ]);
  },

  async listTrainersPerformance(params: {
    branchId: string;
    month: number;
    year: number;
  }): Promise<TrainerPerformanceRowDto[]> {
    const res = await dbPool.query<{
      staffId: string;
      fullName: string;
      phone: string;
      email: string | null;
      completedSessionsMonth: string;
      scheduledSessionsMonth: string;
      cancelledSessionsMonth: string;
      avgRating: string | null;
      ratingCount: string;
    }>(
      `
      SELECT
        nv.MaNhanVien AS "staffId",
        nv.HoTen AS "fullName",
        nv.SDT AS "phone",
        nv.Email AS "email",
        COUNT(lh.MaLichHen) FILTER (
          WHERE lh.TrangThai = 'Đã hoàn thành'
            AND EXTRACT(MONTH FROM lh.NgayTap) = $2
            AND EXTRACT(YEAR FROM lh.NgayTap) = $3
        )::text AS "completedSessionsMonth",
        COUNT(lh.MaLichHen) FILTER (
          WHERE lh.TrangThai = 'Đã đặt'
            AND EXTRACT(MONTH FROM lh.NgayTap) = $2
            AND EXTRACT(YEAR FROM lh.NgayTap) = $3
        )::text AS "scheduledSessionsMonth",
        COUNT(lh.MaLichHen) FILTER (
          WHERE lh.TrangThai = 'Hủy'
            AND EXTRACT(MONTH FROM lh.NgayTap) = $2
            AND EXTRACT(YEAR FROM lh.NgayTap) = $3
        )::text AS "cancelledSessionsMonth",
        ROUND(AVG(lh.DiemDanhGia) FILTER (WHERE lh.DiemDanhGia IS NOT NULL), 2)::text AS "avgRating",
        COUNT(lh.DiemDanhGia)::text AS "ratingCount"
      FROM public.NHAN_VIEN nv
      LEFT JOIN public.LICH_HEN_PT lh
        ON lh.MaNhanVien = nv.MaNhanVien AND lh.MaChiNhanh = $1
      WHERE nv.MaChiNhanh = $1
        AND nv.LoaiNhanVien = 'HLV'
      GROUP BY nv.MaNhanVien, nv.HoTen, nv.SDT, nv.Email
      ORDER BY COUNT(lh.MaLichHen) FILTER (
        WHERE lh.TrangThai = 'Đã hoàn thành'
          AND EXTRACT(MONTH FROM lh.NgayTap) = $2
          AND EXTRACT(YEAR FROM lh.NgayTap) = $3
      ) DESC, nv.HoTen ASC
      `,
      [params.branchId, params.month, params.year],
    );

    return res.rows.map((r) => ({
      staffId: r.staffId,
      fullName: r.fullName,
      phone: r.phone,
      email: r.email,
      completedSessionsMonth: Number(r.completedSessionsMonth),
      scheduledSessionsMonth: Number(r.scheduledSessionsMonth),
      cancelledSessionsMonth: Number(r.cancelledSessionsMonth),
      avgRating: r.avgRating !== null ? Number(r.avgRating) : null,
      ratingCount: Number(r.ratingCount),
    }));
  },

  async listTrainerWorkHistory(staffId: string): Promise<TrainerWorkHistoryItemDto[]> {
    const res = await dbPool.query<{
      historyId: string;
      branchId: string;
      branchName: string;
      roleAtBranch: string;
      startDate: Date;
      endDate: Date | null;
    }>(
      `
      SELECT
        ls.MaLichSu AS "historyId",
        ls.MaChiNhanh AS "branchId",
        cn.TenChiNhanh AS "branchName",
        ls.ChucVuTaiChiNhanh AS "roleAtBranch",
        ls.NgayBatDau AS "startDate",
        ls.NgayKetThuc AS "endDate"
      FROM public.LICH_SU_CONG_TAC ls
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = ls.MaChiNhanh
      WHERE ls.MaNhanVien = $1
      ORDER BY ls.NgayBatDau DESC
      `,
      [staffId],
    );

    return res.rows.map((r) => ({
      historyId: r.historyId,
      branchId: r.branchId,
      branchName: r.branchName,
      roleAtBranch: r.roleAtBranch,
      startDate: r.startDate.toISOString(),
      endDate: r.endDate ? r.endDate.toISOString() : null,
    }));
  },

  async listBranches(): Promise<BranchDto[]> {
    const res = await dbPool.query<BranchDto>(
      `
      SELECT
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        TrangThai AS "status",
        DiaChi AS "address",
        SoDienThoai AS "phone",
        TO_CHAR(GioMoCua, 'HH24:MI') AS "openTime",
        TO_CHAR(GioDongCua, 'HH24:MI') AS "closeTime",
        SucChua::int AS "capacity"
      FROM public.CHI_NHANH
      ORDER BY MaChiNhanh ASC
      `,
    );
    return res.rows;
  },

  async getBranchById(branchId: string): Promise<BranchDto | null> {
    const res = await dbPool.query<BranchDto>(
      `
      SELECT
        MaChiNhanh AS "branchId",
        TenChiNhanh AS "branchName",
        TrangThai AS "status",
        DiaChi AS "address",
        SoDienThoai AS "phone",
        TO_CHAR(GioMoCua, 'HH24:MI') AS "openTime",
        TO_CHAR(GioDongCua, 'HH24:MI') AS "closeTime",
        SucChua::int AS "capacity"
      FROM public.CHI_NHANH
      WHERE MaChiNhanh = $1
      `,
      [branchId],
    );
    return res.rows[0] ?? null;
  },
};
