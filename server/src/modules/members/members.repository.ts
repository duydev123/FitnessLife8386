import { dbPool } from '../../config/database.js';
import type {
  MemberDetailDto,
  MemberListItemDto,
  MemberPackageStatus,
  MembersSummaryKpisDto,
} from './members.types.js';

const MEMBER_ENRICHED_CTE = `
  WITH member_packages AS (
    SELECT
      hv.MaHoiVien,
      hv.HoTen,
      hv.SDT,
      hv.Email,
      hv.CCCD,
      hv.GioiTinh,
      hv.NgaySinh,
      hv.NgayDangKy,
      COALESCE(hv.MaHang, 'UNRANKED') AS MaHang,
      COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS TenHang,
      COALESCE(hhv.TyLeChietKhau, 0) AS TyLeChietKhau,
      hv.TongChiTieuNam,
      hv.DiemTichLuy,
      pkg.active_pkg_name,
      pkg.active_pkg_end,
      pkg.pt_remaining,
      CASE
        WHEN pkg.active_count > 0 AND pkg.min_active_end <= CURRENT_DATE + INTERVAL '14 days' THEN 'expiring'
        WHEN pkg.active_count > 0 THEN 'active'
        WHEN pkg.total_count > 0 THEN 'expired'
        ELSE 'none'
      END AS package_status
    FROM public.HOI_VIEN hv
    LEFT JOIN public.HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) AS total_count,
        COUNT(*) FILTER (WHERE d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE) AS active_count,
        MIN(d.NgayKetThuc) FILTER (WHERE d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE) AS min_active_end,
        (
          SELECT g2.TenGoi
          FROM public.DANG_KY_GOI d2
          JOIN public.GOI_DICH_VU g2 ON g2.MaGoi = d2.MaGoi
          WHERE d2.MaHoiVien = hv.MaHoiVien
            AND d2.TrangThai = 'Đang hiệu lực'
            AND d2.NgayKetThuc >= CURRENT_DATE
          ORDER BY d2.NgayKetThuc DESC
          LIMIT 1
        ) AS active_pkg_name,
        MAX(d.NgayKetThuc) FILTER (WHERE d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE) AS active_pkg_end,
        COALESCE(
          SUM(d.SoBuoiConLai) FILTER (
            WHERE d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE
          ),
          0
        ) AS pt_remaining
      FROM public.DANG_KY_GOI d
      WHERE d.MaHoiVien = hv.MaHoiVien
    ) pkg ON TRUE
  )
`;

export const membersRepository = {
  async getKpis(): Promise<MembersSummaryKpisDto> {
    const res = await dbPool.query<{
      totalMembers: string;
      newThisMonth: string;
      activePackages: string;
      expiringSoon: string;
    }>(
      `
      ${MEMBER_ENRICHED_CTE}
      SELECT
        COUNT(*)::text AS "totalMembers",
        COUNT(*) FILTER (
          WHERE DATE_TRUNC('month', NgayDangKy) = DATE_TRUNC('month', CURRENT_DATE)
        )::text AS "newThisMonth",
        COUNT(*) FILTER (WHERE package_status IN ('active', 'expiring'))::text AS "activePackages",
        COUNT(*) FILTER (WHERE package_status = 'expiring')::text AS "expiringSoon"
      FROM member_packages
      `,
    );
    const r = res.rows[0];
    return {
      totalMembers: Number(r?.totalMembers ?? 0),
      newThisMonth: Number(r?.newThisMonth ?? 0),
      activePackages: Number(r?.activePackages ?? 0),
      expiringSoon: Number(r?.expiringSoon ?? 0),
    };
  },

  async listMembers(params: {
    search?: string | undefined;
    tier: string;
    packageStatus: string;
    registeredRange: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: MemberListItemDto[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(
        `(MaHoiVien ILIKE $${idx} OR HoTen ILIKE $${idx} OR SDT ILIKE $${idx} OR CCCD ILIKE $${idx})`,
      );
    }
    if (params.tier !== 'all') {
      values.push(params.tier);
      if (params.tier === 'UNRANKED') {
        conditions.push(`MaHang = $${values.length}`);
      } else {
        conditions.push(`TenHang = $${values.length}`);
      }
    }
    if (params.packageStatus !== 'all') {
      values.push(params.packageStatus);
      conditions.push(`package_status = $${values.length}`);
    }
    if (params.registeredRange === 'this_month') {
      conditions.push(`DATE_TRUNC('month', NgayDangKy) = DATE_TRUNC('month', CURRENT_DATE)`);
    } else if (params.registeredRange === 'last_30_days') {
      conditions.push(`NgayDangKy >= CURRENT_DATE - INTERVAL '30 days'`);
    } else if (params.registeredRange === 'this_year') {
      conditions.push(`EXTRACT(YEAR FROM NgayDangKy) = EXTRACT(YEAR FROM CURRENT_DATE)`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await dbPool.query<{ total: string }>(
      `${MEMBER_ENRICHED_CTE} SELECT COUNT(*)::text AS total FROM member_packages ${whereClause}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      memberId: string;
      fullName: string;
      phone: string;
      email: string;
      nationalId: string;
      gender: 'Nam' | 'Nữ';
      birthDate: string;
      registeredDate: string;
      tierId: string;
      tierName: string;
      discountRate: string;
      annualSpending: string;
      loyaltyPoints: number;
      packageStatus: MemberPackageStatus;
      activePackageName: string | null;
      activePackageExpiry: string | null;
      ptSessionsRemaining: string;
    }>(
      `
      ${MEMBER_ENRICHED_CTE}
      SELECT
        MaHoiVien AS "memberId",
        HoTen AS "fullName",
        SDT AS "phone",
        Email AS "email",
        CCCD AS "nationalId",
        GioiTinh AS "gender",
        TO_CHAR(NgaySinh, 'YYYY-MM-DD') AS "birthDate",
        TO_CHAR(NgayDangKy, 'YYYY-MM-DD') AS "registeredDate",
        MaHang AS "tierId",
        TenHang AS "tierName",
        TyLeChietKhau::text AS "discountRate",
        TongChiTieuNam::text AS "annualSpending",
        DiemTichLuy AS "loyaltyPoints",
        package_status AS "packageStatus",
        active_pkg_name AS "activePackageName",
        TO_CHAR(active_pkg_end, 'YYYY-MM-DD') AS "activePackageExpiry",
        pt_remaining::text AS "ptSessionsRemaining"
      FROM member_packages
      ${whereClause}
      ORDER BY NgayDangKy DESC, MaHoiVien DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataRes.rows.map((r) => ({
        memberId: r.memberId,
        fullName: r.fullName,
        phone: r.phone,
        email: r.email,
        nationalId: r.nationalId,
        gender: r.gender,
        birthDate: r.birthDate,
        registeredDate: r.registeredDate,
        tierId: r.tierId,
        tierName: r.tierName,
        discountRate: Number(r.discountRate),
        annualSpending: Number(r.annualSpending),
        loyaltyPoints: r.loyaltyPoints,
        packageStatus: r.packageStatus,
        activePackageName: r.activePackageName,
        activePackageExpiry: r.activePackageExpiry,
        ptSessionsRemaining: Number(r.ptSessionsRemaining),
      })),
    };
  },

  async findMemberDetail(memberId: string): Promise<MemberDetailDto | null> {
    const baseRes = await dbPool.query<{
      memberId: string;
      fullName: string;
      phone: string;
      email: string;
      nationalId: string;
      gender: 'Nam' | 'Nữ';
      birthDate: string;
      registeredDate: string;
      tierId: string;
      tierName: string;
      discountRate: string;
      annualSpending: string;
      loyaltyPoints: number;
      packageStatus: MemberPackageStatus;
      activePackageName: string | null;
      activePackageExpiry: string | null;
      ptSessionsRemaining: string;
    }>(
      `
      ${MEMBER_ENRICHED_CTE}
      SELECT
        MaHoiVien AS "memberId",
        HoTen AS "fullName",
        SDT AS "phone",
        Email AS "email",
        CCCD AS "nationalId",
        GioiTinh AS "gender",
        TO_CHAR(NgaySinh, 'YYYY-MM-DD') AS "birthDate",
        TO_CHAR(NgayDangKy, 'YYYY-MM-DD') AS "registeredDate",
        MaHang AS "tierId",
        TenHang AS "tierName",
        TyLeChietKhau::text AS "discountRate",
        TongChiTieuNam::text AS "annualSpending",
        DiemTichLuy AS "loyaltyPoints",
        package_status AS "packageStatus",
        active_pkg_name AS "activePackageName",
        TO_CHAR(active_pkg_end, 'YYYY-MM-DD') AS "activePackageExpiry",
        pt_remaining::text AS "ptSessionsRemaining"
      FROM member_packages
      WHERE MaHoiVien = $1
      `,
      [memberId],
    );

    const b = baseRes.rows[0];
    if (!b) return null;

    const [subsRes, invRes, ciRes] = await Promise.all([
      dbPool.query<{
        subscriptionId: string;
        packageId: string;
        packageName: string;
        category: string;
        invoiceId: string;
        startDate: string;
        endDate: string;
        status: string;
        ptSessionsRemaining: number;
      }>(
        `
        SELECT
          d.MaDangKy AS "subscriptionId",
          d.MaGoi AS "packageId",
          g.TenGoi AS "packageName",
          g.PhanLoaiDichVu AS "category",
          d.MaHoaDon AS "invoiceId",
          TO_CHAR(d.NgayBatDau, 'YYYY-MM-DD') AS "startDate",
          TO_CHAR(d.NgayKetThuc, 'YYYY-MM-DD') AS "endDate",
          d.TrangThai AS "status",
          d.SoBuoiConLai AS "ptSessionsRemaining"
        FROM public.DANG_KY_GOI d
        JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        WHERE d.MaHoiVien = $1
        ORDER BY d.NgayBatDau DESC, d.MaDangKy DESC
        LIMIT 20
        `,
        [memberId],
      ),
      dbPool.query<{
        invoiceId: string;
        createdAt: Date;
        finalAmount: string;
        paymentMethod: string;
        channel: string;
        status: string;
      }>(
        `
        SELECT
          MaHoaDon AS "invoiceId",
          NgayLap AS "createdAt",
          ThanhTien::text AS "finalAmount",
          HinhThucThanhToan AS "paymentMethod",
          KenhLap AS "channel",
          TrangThai AS "status"
        FROM public.HOA_DON
        WHERE MaHoiVien = $1
        ORDER BY NgayLap DESC
        LIMIT 10
        `,
        [memberId],
      ),
      dbPool.query<{
        checkInId: string;
        branchName: string;
        checkInTime: Date;
        checkOutTime: Date | null;
      }>(
        `
        SELECT
          ci.MaCheckIn AS "checkInId",
          cn.TenChiNhanh AS "branchName",
          ci.ThoiGianVao AS "checkInTime",
          ci.ThoiGianRa AS "checkOutTime"
        FROM public.CHECK_IN ci
        JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = ci.MaChiNhanh
        WHERE ci.MaHoiVien = $1
        ORDER BY ci.ThoiGianVao DESC
        LIMIT 10
        `,
        [memberId],
      ),
    ]);

    return {
      memberId: b.memberId,
      fullName: b.fullName,
      phone: b.phone,
      email: b.email,
      nationalId: b.nationalId,
      gender: b.gender,
      birthDate: b.birthDate,
      registeredDate: b.registeredDate,
      tierId: b.tierId,
      tierName: b.tierName,
      discountRate: Number(b.discountRate),
      annualSpending: Number(b.annualSpending),
      loyaltyPoints: b.loyaltyPoints,
      packageStatus: b.packageStatus,
      activePackageName: b.activePackageName,
      activePackageExpiry: b.activePackageExpiry,
      ptSessionsRemaining: Number(b.ptSessionsRemaining),
      subscriptions: subsRes.rows,
      recentInvoices: invRes.rows.map((r) => ({
        invoiceId: r.invoiceId,
        createdAt: r.createdAt.toISOString(),
        finalAmount: Number(r.finalAmount),
        paymentMethod: r.paymentMethod,
        channel: r.channel,
        status: r.status,
      })),
      recentCheckins: ciRes.rows.map((r) => ({
        checkInId: r.checkInId,
        branchName: r.branchName,
        checkInTime: r.checkInTime.toISOString(),
        checkOutTime: r.checkOutTime ? r.checkOutTime.toISOString() : null,
      })),
    };
  },

  async createMember(params: {
    memberId: string;
    fullName: string;
    phone: string;
    email: string;
    nationalId: string;
    gender: 'Nam' | 'Nữ';
    birthDate: string;
  }): Promise<void> {
    await dbPool.query(
      `
      INSERT INTO public.HOI_VIEN
        (MaHoiVien, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy, TongChiTieuNam, DiemTichLuy)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7::date, CURRENT_DATE, 0, 0)
      `,
      [
        params.memberId,
        params.fullName,
        params.phone,
        params.email,
        params.nationalId,
        params.gender,
        params.birthDate,
      ],
    );
  },

  async updateMember(
    memberId: string,
    patch: {
      fullName?: string | undefined;
      phone?: string | undefined;
      email?: string | undefined;
      gender?: 'Nam' | 'Nữ' | undefined;
      birthDate?: string | undefined;
    },
  ): Promise<boolean> {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (patch.fullName !== undefined) {
      values.push(patch.fullName);
      sets.push(`HoTen = $${values.length}`);
    }
    if (patch.phone !== undefined) {
      values.push(patch.phone);
      sets.push(`SDT = $${values.length}`);
    }
    if (patch.email !== undefined) {
      values.push(patch.email);
      sets.push(`Email = $${values.length}`);
    }
    if (patch.gender !== undefined) {
      values.push(patch.gender);
      sets.push(`GioiTinh = $${values.length}`);
    }
    if (patch.birthDate !== undefined) {
      values.push(patch.birthDate);
      sets.push(`NgaySinh = $${values.length}::date`);
    }

    if (sets.length === 0) return true;

    values.push(memberId);
    const res = await dbPool.query(
      `UPDATE public.HOI_VIEN SET ${sets.join(', ')} WHERE MaHoiVien = $${values.length}`,
      values,
    );
    return (res.rowCount ?? 0) > 0;
  },
};
