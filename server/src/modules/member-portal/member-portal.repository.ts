import { createHash } from 'node:crypto';
import { dbPool, withTransaction } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { generateEntityId } from '../../utils/moduleHelpers.js';
import type {
  MemberActivePackageDto,
  MemberHistoryCheckinDto,
  MemberHistoryInvoiceDto,
  MemberHistoryPtDto,
  MemberInvoiceDetailDto,
  MemberMembershipsPageDto,
  MemberOverviewDto,
  MemberProfileDto,
  MemberPtOptionsDto,
  MemberPtSlotDto,
  MemberStoreCatalogDto,
  OnlineCheckoutReceiptDto,
} from './member-portal.types.js';

function iso(v: Date | string): string {
  return v instanceof Date ? v.toISOString() : new Date(v).toISOString();
}

function isoDate(v: Date | string): string {
  if (v instanceof Date) {
    const yyyy = v.getFullYear();
    const mm = String(v.getMonth() + 1).padStart(2, '0');
    const dd = String(v.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return String(v).slice(0, 10);
}

export const memberPortalRepository = {
  async getQrEligibility(memberId: string): Promise<{
    hasOpenSession: boolean;
    hasEligibleMembership: boolean;
  }> {
    const res = await dbPool.query<{
      has_open_session: boolean;
      has_eligible_membership: boolean;
    }>(
      `
      SELECT
        EXISTS(
          SELECT 1
          FROM public.CHECK_IN_ACTIVE
          WHERE MaHoiVien = $1
        ) AS has_open_session,
        EXISTS(
          SELECT 1
          FROM public.DANG_KY_GOI d
          JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
          WHERE d.MaHoiVien = $1
            AND d.TrangThai = 'Đang hiệu lực'
            AND CURRENT_DATE BETWEEN d.NgayBatDau AND d.NgayKetThuc
            AND g.PhanLoaiDichVu IN ('Gym', 'Yoga', 'PT 1-1')
        ) AS has_eligible_membership
      `,
      [memberId],
    );
    const row = res.rows[0];
    return {
      hasOpenSession: Boolean(row?.has_open_session),
      hasEligibleMembership: Boolean(row?.has_eligible_membership),
    };
  },

  async getOverview(memberId: string): Promise<MemberOverviewDto | null> {
    const profileRes = await dbPool.query<{
      mahoivien: string;
      hoten: string;
      sdt: string;
      email: string;
      cccd: string;
      gioitinh: 'Nam' | 'Nữ';
      ngaysinh: Date | string;
      ngaydangky: Date | string;
      tongchitieunam: number;
      diemtichluy: number;
      mahang: string;
      tenhang: string;
      tylechietkhau: number;
    }>(
      `
      SELECT
        hv.MaHoiVien AS mahoivien,
        hv.HoTen AS hoten,
        hv.SDT AS sdt,
        hv.Email AS email,
        hv.CCCD AS cccd,
        hv.GioiTinh AS gioitinh,
        hv.NgaySinh AS ngaysinh,
        hv.NgayDangKy AS ngaydangky,
        hv.TongChiTieuNam::float8 AS tongchitieunam,
        hv.DiemTichLuy::int AS diemtichluy,
        COALESCE(hv.MaHang, 'UNRANKED') AS mahang,
        COALESCE(hh.TenHang, 'Chưa xếp hạng') AS tenhang,
        COALESCE(hh.TyLeChietKhau, 0)::float8 AS tylechietkhau
      FROM public.HOI_VIEN hv
      LEFT JOIN public.HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
      WHERE hv.MaHoiVien = $1
      `,
      [memberId],
    );

    const p = profileRes.rows[0];
    if (!p) return null;

    const [tiersRes, pkgRes, ptRes, ciRes, eligRes] = await Promise.all([
      dbPool.query<{ mahang: string; tenhang: string; dieukienchitieu: number }>(
        `
        SELECT MaHang AS mahang, TenHang AS tenhang, DieuKienChiTieu::float8 AS dieukienchitieu
        FROM public.HANG_HOI_VIEN
        WHERE DieuKienChiTieu > $1
        ORDER BY DieuKienChiTieu ASC
        LIMIT 1
        `,
        [p.tongchitieunam],
      ),
      dbPool.query<{
        madangky: string;
        magoi: string;
        tengoi: string;
        phanloaidichvu: string;
        ngaybatdau: Date | string;
        ngayketthuc: Date | string;
        ngaymua: Date | string | null;
        trangthai: string;
        sobuoiptconlai: number | null;
        reserved_pt: number;
        total_active: number;
      }>(
        `
        SELECT
          d.MaDangKy AS madangky,
          d.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          g.PhanLoaiDichVu AS phanloaidichvu,
          d.NgayBatDau AS ngaybatdau,
          d.NgayKetThuc AS ngayketthuc,
          hd.NgayLap AT TIME ZONE current_setting('TimeZone') AS ngaymua,
          d.TrangThai AS trangthai,
          d.SoBuoiConLai AS sobuoiptconlai,
          COALESCE(pt_res.reserved_count, 0)::int AS reserved_pt,
          COUNT(*) OVER()::int AS total_active
        FROM public.DANG_KY_GOI d
        JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        LEFT JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
        LEFT JOIN (
          SELECT MaDangKy, COUNT(*)::int AS reserved_count
          FROM public.LICH_HEN_PT
          WHERE TrangThai = 'Đã đặt'
          GROUP BY MaDangKy
        ) pt_res ON pt_res.MaDangKy = d.MaDangKy
        WHERE d.MaHoiVien = $1
          AND d.TrangThai = 'Đang hiệu lực'
          AND d.NgayKetThuc >= CURRENT_DATE
        ORDER BY d.NgayKetThuc ASC
        LIMIT 3
        `,
        [memberId],
      ),
      dbPool.query<{
        malichhen: string;
        machinhanh: string;
        tenchinhanh: string;
        manhanvien: string;
        tenhlv: string;
        ngaytap: Date | string;
        batdau: string;
        ketthuc: string;
        trangthai: string;
      }>(
        `
        SELECT
          lh.MaLichHen AS malichhen,
          lh.MaChiNhanh AS machinhanh,
          cn.TenChiNhanh AS tenchinhanh,
          lh.MaNhanVien AS manhanvien,
          nv.HoTen AS tenhlv,
          lh.NgayTap AS ngaytap,
          lh.BatDau::text AS batdau,
          lh.KetThuc::text AS ketthuc,
          lh.TrangThai AS trangthai
        FROM public.LICH_HEN_PT lh
        JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = lh.MaChiNhanh
        JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = lh.MaNhanVien
        WHERE lh.MaHoiVien = $1
          AND lh.TrangThai = 'Đã đặt'
          AND lh.NgayTap >= CURRENT_DATE
        ORDER BY lh.NgayTap ASC, lh.BatDau ASC
        LIMIT 5
        `,
        [memberId],
      ),
      dbPool.query<{
        macheckin: string;
        machinhanh: string;
        tenchinhanh: string;
        thoigianvao: Date | string;
        thoigianra: Date | string | null;
      }>(
        `
        SELECT
          ci.MaCheckIn AS macheckin,
          ci.MaChiNhanh AS machinhanh,
          cn.TenChiNhanh AS tenchinhanh,
          ci.ThoiGianVao AS thoigianvao,
          ci.ThoiGianRa AS thoigianra
        FROM public.CHECK_IN ci
        JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = ci.MaChiNhanh
        WHERE ci.MaHoiVien = $1
        ORDER BY ci.ThoiGianVao DESC
        LIMIT 5
        `,
        [memberId],
      ),
      this.getQrEligibility(memberId),
    ]);

    const nextTierRow = tiersRes.rows[0];
    const profile: MemberProfileDto = {
      maHoiVien: p.mahoivien,
      hoTen: p.hoten,
      sdt: p.sdt,
      email: p.email,
      cccd: p.cccd,
      gioiTinh: p.gioitinh,
      ngaySinh: isoDate(p.ngaysinh),
      ngayDangKy: isoDate(p.ngaydangky),
      tongChiTieuNam: Number(p.tongchitieunam),
      diemTichLuy: Number(p.diemtichluy),
      maHang: p.mahang,
      tenHang: p.tenhang,
      tyLeChietKhau: Number(p.tylechietkhau),
      nextTier: nextTierRow
        ? {
            maHang: nextTierRow.mahang,
            tenHang: nextTierRow.tenhang,
            dieuKienChiTieu: Number(nextTierRow.dieukienchitieu),
            remainingSpend: Math.max(0, Number(nextTierRow.dieukienchitieu) - Number(p.tongchitieunam)),
          }
        : null,
    };

    const activePackages: MemberActivePackageDto[] = pkgRes.rows.map((r) => {
      const isPt = r.phanloaidichvu === 'PT 1-1' || r.phanloaidichvu === 'PT';
      const remaining = isPt && r.sobuoiptconlai !== null ? Number(r.sobuoiptconlai) : null;
      const reserved = isPt ? Number(r.reserved_pt ?? 0) : 0;
      return {
        maDangKy: r.madangky,
        maGoi: r.magoi,
        tenGoi: r.tengoi,
        phanLoaiDichVu: r.phanloaidichvu,
        ngayBatDau: isoDate(r.ngaybatdau),
        ngayKetThuc: isoDate(r.ngayketthuc),
        ngayMua: r.ngaymua ? iso(r.ngaymua) : undefined,
        trangThai: r.trangthai,
        soBuoiPTConLai: remaining,
        soBuoiPTDaDat: reserved,
        soBuoiPTCoTheDat: remaining !== null ? Math.max(0, remaining - reserved) : 0,
      };
    });
    const activePackagesTotal = Number(pkgRes.rows[0]?.total_active ?? 0);

    return {
      profile,
      activePackages,
      activePackagesTotal,
      qrEligibility: {
        eligible: eligRes.hasOpenSession || eligRes.hasEligibleMembership,
        mode: eligRes.hasOpenSession
          ? 'CHECKOUT'
          : eligRes.hasEligibleMembership
            ? 'CHECKIN'
            : 'NONE',
      },
      upcomingAppointments: ptRes.rows.map((r) => ({
        maLichHen: r.malichhen,
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        maNhanVien: r.manhanvien,
        tenHlv: r.tenhlv,
        ngayTap: isoDate(r.ngaytap),
        batDau: r.batdau.slice(0, 5),
        ketThuc: r.ketthuc.slice(0, 5),
        trangThai: r.trangthai,
      })),
      recentCheckins: ciRes.rows.map((r) => ({
        maCheckIn: r.macheckin,
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        thoiGianVao: iso(r.thoigianvao),
        thoiGianRa: r.thoigianra ? iso(r.thoigianra) : null,
      })),
    };
  },

  async getMemberships(params: {
    memberId: string;
    search?: string;
    status: 'all' | 'Đang hiệu lực' | 'Sắp hết hạn' | 'Hết hạn' | 'Chờ thanh toán';
    category: 'all' | 'Gym' | 'PT 1-1' | 'Yoga' | 'Spa';
    sort: 'exp_asc' | 'exp_desc' | 'purchase_desc';
    page: number;
    limit: number;
  }): Promise<MemberMembershipsPageDto> {
    const conditions: string[] = ['d.MaHoiVien = $1'];
    const values: unknown[] = [params.memberId];

    if (params.search && params.search.trim()) {
      values.push(`%${params.search.trim()}%`);
      conditions.push(`g.TenGoi ILIKE $${values.length}`);
    }

    if (params.category !== 'all') {
      values.push(params.category);
      conditions.push(`g.PhanLoaiDichVu = $${values.length}`);
    }

    if (params.status === 'Sắp hết hạn') {
      conditions.push(
        "d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE AND d.NgayKetThuc <= (CURRENT_DATE + INTERVAL '14 days')",
      );
    } else if (params.status === 'Hết hạn') {
      conditions.push(
        "(d.TrangThai = 'Hết hạn' OR (d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc < CURRENT_DATE))",
      );
    } else if (params.status === 'Đang hiệu lực') {
      conditions.push("d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE");
    } else if (params.status === 'Chờ thanh toán') {
      conditions.push("d.TrangThai = 'Chờ thanh toán'");
    }

    const orderBy =
      params.sort === 'exp_desc'
        ? 'd.NgayKetThuc DESC, d.MaDangKy DESC'
        : params.sort === 'purchase_desc'
          ? 'COALESCE(hd.NgayLap, d.NgayBatDau::timestamp) DESC, d.MaDangKy DESC'
          : 'd.NgayKetThuc ASC, d.MaDangKy ASC';

    const offset = (params.page - 1) * params.limit;
    const limitIdx = values.length + 1;
    const offsetIdx = values.length + 2;

    const [listRes, summaryRes] = await Promise.all([
      dbPool.query<{
        madangky: string;
        magoi: string;
        tengoi: string;
        phanloaidichvu: string;
        ngaybatdau: Date | string;
        ngayketthuc: Date | string;
        ngaymua: Date | string | null;
        trangthai: string;
        sobuoiptconlai: number | null;
        reserved_pt: number;
        total_count: number;
      }>(
        `
        SELECT
          d.MaDangKy AS madangky,
          d.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          g.PhanLoaiDichVu AS phanloaidichvu,
          d.NgayBatDau AS ngaybatdau,
          d.NgayKetThuc AS ngayketthuc,
          hd.NgayLap AT TIME ZONE current_setting('TimeZone') AS ngaymua,
          d.TrangThai AS trangthai,
          d.SoBuoiConLai AS sobuoiptconlai,
          COALESCE(pt_res.reserved_count, 0)::int AS reserved_pt,
          COUNT(*) OVER()::int AS total_count
        FROM public.DANG_KY_GOI d
        JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        LEFT JOIN public.HOA_DON hd ON hd.MaHoaDon = d.MaHoaDon
        LEFT JOIN (
          SELECT MaDangKy, COUNT(*)::int AS reserved_count
          FROM public.LICH_HEN_PT
          WHERE TrangThai = 'Đã đặt'
          GROUP BY MaDangKy
        ) pt_res ON pt_res.MaDangKy = d.MaDangKy
        WHERE ${conditions.join(' AND ')}
        ORDER BY ${orderBy}
        LIMIT $${limitIdx} OFFSET $${offsetIdx}
        `,
        [...values, params.limit, offset],
      ),
      dbPool.query<{
        active_count: number;
        expiring_soon_count: number;
        bookable_pt_sessions: number;
      }>(
        `
        SELECT
          COUNT(*) FILTER (WHERE d.TrangThai = 'Đang hiệu lực' AND d.NgayKetThuc >= CURRENT_DATE)::int AS active_count,
          COUNT(*) FILTER (
            WHERE d.TrangThai = 'Đang hiệu lực'
              AND d.NgayKetThuc >= CURRENT_DATE
              AND d.NgayKetThuc <= (CURRENT_DATE + INTERVAL '14 days')
          )::int AS expiring_soon_count,
          COALESCE(SUM(
            CASE
              WHEN g.PhanLoaiDichVu ILIKE '%PT%'
                AND d.TrangThai = 'Đang hiệu lực'
                AND d.NgayKetThuc >= CURRENT_DATE
              THEN GREATEST(0, COALESCE(d.SoBuoiConLai, 0) - COALESCE(pt_res.reserved_count, 0))
              ELSE 0
            END
          ), 0)::int AS bookable_pt_sessions
        FROM public.DANG_KY_GOI d
        JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        LEFT JOIN (
          SELECT MaDangKy, COUNT(*)::int AS reserved_count
          FROM public.LICH_HEN_PT
          WHERE TrangThai = 'Đã đặt'
          GROUP BY MaDangKy
        ) pt_res ON pt_res.MaDangKy = d.MaDangKy
        WHERE d.MaHoiVien = $1
        `,
        [params.memberId],
      ),
    ]);

    const s = summaryRes.rows[0];
    return {
      total: Number(listRes.rows[0]?.total_count ?? 0),
      summary: {
        active: Number(s?.active_count ?? 0),
        expiringSoon: Number(s?.expiring_soon_count ?? 0),
        totalBookablePtSessions: Number(s?.bookable_pt_sessions ?? 0),
      },
      items: listRes.rows.map((r) => {
        const isPt = r.phanloaidichvu === 'PT 1-1' || r.phanloaidichvu === 'PT';
        const remaining = isPt && r.sobuoiptconlai !== null ? Number(r.sobuoiptconlai) : null;
        const reserved = isPt ? Number(r.reserved_pt ?? 0) : 0;
        return {
          maDangKy: r.madangky,
          maGoi: r.magoi,
          tenGoi: r.tengoi,
          phanLoaiDichVu: r.phanloaidichvu,
          ngayBatDau: isoDate(r.ngaybatdau),
          ngayKetThuc: isoDate(r.ngayketthuc),
          ngayMua: r.ngaymua ? iso(r.ngaymua) : undefined,
          trangThai: r.trangthai,
          soBuoiPTConLai: remaining,
          soBuoiPTDaDat: reserved,
          soBuoiPTCoTheDat: remaining !== null ? Math.max(0, remaining - reserved) : 0,
        };
      }),
    };
  },

  async updateProfile(
    memberId: string,
    input: { hoTen: string; sdt: string; gioiTinh: 'Nam' | 'Nữ'; ngaySinh: string },
  ): Promise<void> {
    const res = await dbPool.query(
      `
      UPDATE public.HOI_VIEN
      SET HoTen = $2, SDT = $3, GioiTinh = $4, NgaySinh = $5::date
      WHERE MaHoiVien = $1
      `,
      [memberId, input.hoTen, input.sdt, input.gioiTinh, input.ngaySinh],
    );
    if (res.rowCount === 0) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Không tìm thấy hồ sơ hội viên');
    }
  },

  async getStoreCatalog(branchId: string, search?: string): Promise<MemberStoreCatalogDto | null> {
    const branchesRes = await dbPool.query<{
      machinhanh: string;
      tenchinhanh: string;
      trangthai: string;
    }>(
      `
      SELECT MaChiNhanh AS machinhanh, TenChiNhanh AS tenchinhanh, TrangThai AS trangthai
      FROM public.CHI_NHANH
      WHERE TrangThai = 'Đang hoạt động'
      ORDER BY MaChiNhanh ASC
      `,
    );

    const branch = branchesRes.rows.find((b) => b.machinhanh === branchId);
    if (!branch) return null;

    const searchPattern = search ? `%${search}%` : null;

    const [pkgRes, prodRes] = await Promise.all([
      dbPool.query<{
        magoi: string;
        tengoi: string;
        phanloaidichvu: string;
        thoihansudung: number | null;
        dongianiemyet: number;
        sobuoipt: number | null;
        trangthai_cn: 'Đang hoạt động' | 'Tạm ngừng';
      }>(
        `
        SELECT
          g.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          g.PhanLoaiDichVu AS phanloaidichvu,
          g.ThoiHanSuDung AS thoihansudung,
          g.DonGiaNiemYet::float8 AS dongianiemyet,
          g.SoBuoiPT AS sobuoipt,
          COALESCE(dvcn.TrangThai, 'Đang hoạt động') AS trangthai_cn
        FROM public.GOI_DICH_VU g
        LEFT JOIN public.DICH_VU_CHI_NHANH dvcn
          ON dvcn.MaGoi = g.MaGoi AND dvcn.MaChiNhanh = $1
        WHERE ($2::text IS NULL OR g.TenGoi ILIKE $2 OR g.PhanLoaiDichVu ILIKE $2)
        ORDER BY g.DonGiaNiemYet ASC
        `,
        [branchId, searchPattern],
      ),
      dbPool.query<{
        masanpham: string;
        tensanpham: string;
        loaisanpham: string;
        dongianiemyet: number;
        soluongton: number;
        trangthaitonkho: 'Hết hàng' | 'Sắp hết hàng' | 'Bình thường';
      }>(
        `
        SELECT
          sp.MaSanPham AS masanpham,
          sp.TenSanPham AS tensanpham,
          sp.LoaiSanPham AS loaisanpham,
          sp.DonGiaNiemYet::float8 AS dongianiemyet,
          COALESCE(tk.SoLuongTon, 0)::int AS soluongton,
          CASE
            WHEN COALESCE(tk.SoLuongTon, 0) = 0 THEN 'Hết hàng'
            WHEN COALESCE(tk.SoLuongTon, 0) <= COALESCE(tk.NguongCanhBao, 10) THEN 'Sắp hết hàng'
            ELSE 'Bình thường'
          END AS trangthaitonkho
        FROM public.SAN_PHAM sp
        LEFT JOIN public.TON_KHO tk ON tk.MaSanPham = sp.MaSanPham AND tk.MaChiNhanh = $1
        WHERE ($2::text IS NULL OR sp.TenSanPham ILIKE $2 OR sp.LoaiSanPham ILIKE $2)
        ORDER BY sp.TenSanPham ASC
        `,
        [branchId, searchPattern],
      ),
    ]);

    return {
      branch: {
        maChiNhanh: branch.machinhanh,
        tenChiNhanh: branch.tenchinhanh,
        trangThai: branch.trangthai,
      },
      branches: branchesRes.rows.map((b) => ({
        maChiNhanh: b.machinhanh,
        tenChiNhanh: b.tenchinhanh,
        trangThai: b.trangthai,
      })),
      packages: pkgRes.rows.map((r) => ({
        maGoi: r.magoi,
        tenGoi: r.tengoi,
        phanLoaiDichVu: r.phanloaidichvu,
        thoiHanSuDung: r.thoihansudung,
        donGiaNiemYet: Number(r.dongianiemyet),
        soBuoiPT: r.sobuoipt,
        trangThaiTaiChiNhanh: r.trangthai_cn,
      })),
      products: prodRes.rows.map((r) => ({
        maSanPham: r.masanpham,
        tenSanPham: r.tensanpham,
        loaiSanPham: r.loaisanpham,
        donGiaNiemYet: Number(r.dongianiemyet),
        soLuongTon: Number(r.soluongton),
        trangThaiTonKho: r.trangthaitonkho,
      })),
    };
  },

  async createOnlineInvoice(params: {
    memberId: string;
    branchId: string;
    paymentMethod: 'VNPay' | 'Thẻ';
    idempotencyKey?: string | undefined;
    serviceItems: Array<{ maGoi: string; soLuong: number }>;
    productItems: Array<{ maSanPham: string; soLuong: number }>;
    paymentMode?: 'SIMULATED_SANDBOX' | 'DISABLED';
  }): Promise<OnlineCheckoutReceiptDto> {
    const trimmedKey = params.idempotencyKey?.trim();
    const fingerprint = trimmedKey
      ? createHash('sha256')
          .update(
            JSON.stringify({
              branchId: params.branchId,
              paymentMethod: params.paymentMethod,
              serviceItems: [...params.serviceItems].sort((a, b) => a.maGoi.localeCompare(b.maGoi)),
              productItems: [...params.productItems].sort((a, b) =>
                a.maSanPham.localeCompare(b.maSanPham),
              ),
            }),
          )
          .digest('hex')
      : null;

    return withTransaction(async (client) => {
      if (trimmedKey && fingerprint) {
        await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
          `${params.memberId}:${trimmedKey}`,
        ]);
        await client.query(
          `DELETE FROM public.CHECKOUT_IDEMPOTENCY WHERE MaHoiVien = $1 AND IdempotencyKey = $2 AND ExpiresAt <= LOCALTIMESTAMP`,
          [params.memberId, trimmedKey],
        );
        const existingRes = await client.query<{
          payloadfingerprint: string;
          mahoadon: string;
          machinhanh: string;
          hinhthucthanhtoan: 'VNPay' | 'Thẻ';
          tongtien: number;
          giamgia: number;
          thanhtien: number;
          trangthai: string;
          expires_at: Date | string;
        }>(
          `
          SELECT
            ci.PayloadFingerprint AS payloadfingerprint,
            ci.MaHoaDon AS mahoadon,
            hd.MaChiNhanh AS machinhanh,
            hd.HinhThucThanhToan AS hinhthucthanhtoan,
            hd.TongTien::float8 AS tongtien,
            hd.GiamGia::float8 AS giamgia,
            hd.ThanhTien::float8 AS thanhtien,
            hd.TrangThai AS trangthai,
            (hd.NgayLap + INTERVAL '15 minutes') AT TIME ZONE current_setting('TimeZone') AS expires_at
          FROM public.CHECKOUT_IDEMPOTENCY ci
          JOIN public.HOA_DON hd ON hd.MaHoaDon = ci.MaHoaDon
          WHERE ci.MaHoiVien = $1 AND ci.IdempotencyKey = $2
          `,
          [params.memberId, trimmedKey],
        );
        const existing = existingRes.rows[0];
        if (existing) {
          if (existing.payloadfingerprint !== fingerprint) {
            throw new AppError(
              409,
              'IDEMPOTENCY_CONFLICT',
              'Idempotency key đã được sử dụng cho một đơn hàng khác',
            );
          }
          return {
            maHoaDon: existing.mahoadon,
            transactionRef: `TXN-${existing.mahoadon}`,
            maChiNhanh: existing.machinhanh,
            kenhLap: 'Online',
            hinhThucThanhToan: existing.hinhthucthanhtoan,
            tongTien: Number(existing.tongtien),
            giamGia: Number(existing.giamgia),
            thanhTien: Number(existing.thanhtien),
            trangThai: existing.trangthai,
            expiresAt: iso(existing.expires_at),
            paymentMode: params.paymentMode ?? 'SIMULATED_SANDBOX',
          };
        }
      }

      const memberRes = await client.query<{ tylechietkhau: number }>(
        `
        SELECT COALESCE(hh.TyLeChietKhau, 0)::float8 AS tylechietkhau
        FROM public.HOI_VIEN hv
        LEFT JOIN public.HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
        WHERE hv.MaHoiVien = $1
        `,
        [params.memberId],
      );
      if (!memberRes.rows[0]) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Không tìm thấy hồ sơ hội viên');
      }
      const discountRate = Number(memberRes.rows[0].tylechietkhau);

      let subtotal = 0;
      const resolvedServices: Array<{ maGoi: string; soLuong: number; donGia: number }> = [];
      for (const item of params.serviceItems) {
        const res = await client.query<{ dongia: number; trangthai_cn: string }>(
          `
          SELECT
            g.DonGiaNiemYet::float8 AS dongia,
            COALESCE(dvcn.TrangThai, 'Đang hoạt động') AS trangthai_cn
          FROM public.GOI_DICH_VU g
          LEFT JOIN public.DICH_VU_CHI_NHANH dvcn
            ON dvcn.MaGoi = g.MaGoi AND dvcn.MaChiNhanh = $2
          WHERE g.MaGoi = $1
          `,
          [item.maGoi, params.branchId],
        );
        const row = res.rows[0];
        if (!row) {
          throw new AppError(404, 'PACKAGE_NOT_FOUND', `Gói dịch vụ ${item.maGoi} không tồn tại`);
        }
        if (row.trangthai_cn !== 'Đang hoạt động') {
          throw new AppError(
            422,
            'BRANCH_SERVICE_SUSPENDED',
            `Gói dịch vụ ${item.maGoi} đang tạm ngừng cung cấp tại chi nhánh ${params.branchId}`,
          );
        }
        const donGia = Number(row.dongia);
        subtotal += donGia * item.soLuong;
        resolvedServices.push({ maGoi: item.maGoi, soLuong: item.soLuong, donGia });
      }

      const resolvedProducts: Array<{ maSanPham: string; soLuong: number; donGia: number }> = [];
      for (const item of params.productItems) {
        const res = await client.query<{ dongia: number; soluongton: number }>(
          `
          SELECT sp.DonGiaNiemYet::float8 AS dongia, COALESCE(tk.SoLuongTon, 0)::int AS soluongton
          FROM public.SAN_PHAM sp
          LEFT JOIN public.TON_KHO tk ON tk.MaSanPham = sp.MaSanPham AND tk.MaChiNhanh = $2
          WHERE sp.MaSanPham = $1
          `,
          [item.maSanPham, params.branchId],
        );
        const row = res.rows[0];
        if (!row) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', `Sản phẩm ${item.maSanPham} không tồn tại`);
        }
        if (Number(row.soluongton) < item.soLuong) {
          throw new AppError(
            409,
            'INSUFFICIENT_STOCK',
            `Sản phẩm ${item.maSanPham} không đủ tồn kho tại chi nhánh ${params.branchId}`,
          );
        }
        const donGia = Number(row.dongia);
        subtotal += donGia * item.soLuong;
        resolvedProducts.push({ maSanPham: item.maSanPham, soLuong: item.soLuong, donGia });
      }

      const maHoaDon = generateEntityId('HD', 20);
      const giamGia = Math.round(subtotal * discountRate);

      await client.query(
        `
        INSERT INTO public.HOA_DON (
          MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, GiamGia, KenhLap, HinhThucThanhToan
        ) VALUES ($1, NULL, $2, $3, 0, 'Online', $4)
        `,
        [maHoaDon, params.memberId, params.branchId, params.paymentMethod],
      );

      for (const s of resolvedServices) {
        await client.query(
          `
          INSERT INTO public.CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia)
          VALUES ($1, $2, $3, $4)
          `,
          [maHoaDon, s.maGoi, s.soLuong, s.donGia],
        );
        for (let i = 0; i < s.soLuong; i += 1) {
          await client.query(
            `
            INSERT INTO public.DANG_KY_GOI (
              MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai
            ) VALUES ($1, $2, $3, $4, CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán')
            `,
            [generateEntityId('DK', 20), params.memberId, s.maGoi, maHoaDon],
          );
        }
      }

      for (const pr of resolvedProducts) {
        await client.query(
          `
          INSERT INTO public.CHI_TIET_SAN_PHAM (MaHoaDon, MaSanPham, SoLuong, DonGia)
          VALUES ($1, $2, $3, $4)
          `,
          [maHoaDon, pr.maSanPham, pr.soLuong, pr.donGia],
        );
      }

      if (giamGia > 0) {
        await client.query(
          'UPDATE public.HOA_DON SET GiamGia = $2 WHERE MaHoaDon = $1',
          [maHoaDon, giamGia],
        );
      }

      const invRes = await client.query<{
        tongtien: number;
        giamgia: number;
        thanhtien: number;
        trangthai: string;
      }>(
        `
        SELECT TongTien::float8 AS tongtien, GiamGia::float8 AS giamgia,
               ThanhTien::float8 AS thanhtien, TrangThai AS trangthai
        FROM public.HOA_DON
        WHERE MaHoaDon = $1
        `,
        [maHoaDon],
      );
      const inv = invRes.rows[0]!;
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

      if (trimmedKey && fingerprint) {
        await client.query(
          `
          INSERT INTO public.CHECKOUT_IDEMPOTENCY (
            MaHoiVien, IdempotencyKey, PayloadFingerprint, MaHoaDon
          ) VALUES ($1, $2, $3, $4)
          `,
          [params.memberId, trimmedKey, fingerprint, maHoaDon],
        );
      }

      return {
        maHoaDon,
        transactionRef: `TXN-${maHoaDon}`,
        maChiNhanh: params.branchId,
        kenhLap: 'Online',
        hinhThucThanhToan: params.paymentMethod,
        tongTien: Number(inv.tongtien),
        giamGia: Number(inv.giamgia),
        thanhTien: Number(inv.thanhtien),
        trangThai: inv.trangthai,
        expiresAt,
        paymentMode: params.paymentMode ?? 'SIMULATED_SANDBOX',
      };
    });
  },

  async getMemberInvoiceDetail(
    memberId: string,
    maHoaDon: string,
    paymentMode: 'SIMULATED_SANDBOX' | 'DISABLED' = 'SIMULATED_SANDBOX',
  ): Promise<MemberInvoiceDetailDto> {
    const invRes = await dbPool.query<{
      mahoadon: string;
      mahoivien: string;
      hoten: string;
      tenhang: string;
      machinhanh: string;
      tenchinhanh: string;
      ngaylap: Date | string;
      expires_at: Date | string;
      is_expired: boolean;
      kenhlap: string;
      hinhthucthanhtoan: string;
      tongtien: number;
      giamgia: number;
      thanhtien: number;
      trangthai: string;
    }>(
      `
      SELECT
        hd.MaHoaDon AS mahoadon,
        hd.MaHoiVien AS mahoivien,
        hv.HoTen AS hoten,
        COALESCE(hh.TenHang, 'Chưa xếp hạng') AS tenhang,
        hd.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        hd.NgayLap AT TIME ZONE current_setting('TimeZone') AS ngaylap,
        (hd.NgayLap + INTERVAL '15 minutes') AT TIME ZONE current_setting('TimeZone') AS expires_at,
        (hd.TrangThai = 'Chưa thanh toán' AND LOCALTIMESTAMP > (hd.NgayLap + INTERVAL '15 minutes')) AS is_expired,
        hd.KenhLap AS kenhlap,
        hd.HinhThucThanhToan AS hinhthucthanhtoan,
        hd.TongTien::float8 AS tongtien,
        hd.GiamGia::float8 AS giamgia,
        hd.ThanhTien::float8 AS thanhtien,
        hd.TrangThai AS trangthai
      FROM public.HOA_DON hd
      JOIN public.HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
      LEFT JOIN public.HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = hd.MaChiNhanh
      WHERE hd.MaHoaDon = $1
      `,
      [maHoaDon],
    );
    const inv = invRes.rows[0];
    if (!inv) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${maHoaDon}`);
    }
    if (inv.mahoivien !== memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền xem hóa đơn của hội viên khác');
    }

    const [svcRes, prodRes, regRes] = await Promise.all([
      dbPool.query<{
        magoi: string;
        tengoi: string;
        phanloaidichvu: string;
        soluong: number;
        dongia: number;
        thanhtien: number;
      }>(
        `
        SELECT
          ct.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          g.PhanLoaiDichVu AS phanloaidichvu,
          ct.SoLuong::int AS soluong,
          ct.DonGia::float8 AS dongia,
          ct.ThanhTien::float8 AS thanhtien
        FROM public.CHI_TIET_DICH_VU ct
        JOIN public.GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
        WHERE ct.MaHoaDon = $1
        ORDER BY g.TenGoi ASC
        `,
        [maHoaDon],
      ),
      dbPool.query<{
        masanpham: string;
        tensanpham: string;
        loaisanpham: string;
        soluong: number;
        dongia: number;
        thanhtien: number;
      }>(
        `
        SELECT
          ct.MaSanPham AS masanpham,
          sp.TenSanPham AS tensanpham,
          sp.LoaiSanPham AS loaisanpham,
          ct.SoLuong::int AS soluong,
          ct.DonGia::float8 AS dongia,
          ct.ThanhTien::float8 AS thanhtien
        FROM public.CHI_TIET_SAN_PHAM ct
        JOIN public.SAN_PHAM sp ON sp.MaSanPham = ct.MaSanPham
        WHERE ct.MaHoaDon = $1
        ORDER BY sp.TenSanPham ASC
        `,
        [maHoaDon],
      ),
      dbPool.query<{
        madangky: string;
        magoi: string;
        tengoi: string;
        ngaybatdau: Date | string;
        ngayketthuc: Date | string;
        trangthai: string;
        sobuoiconlai: number | null;
      }>(
        `
        SELECT
          dk.MaDangKy AS madangky,
          dk.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          dk.NgayBatDau AS ngaybatdau,
          dk.NgayKetThuc AS ngayketthuc,
          dk.TrangThai AS trangthai,
          dk.SoBuoiConLai::int AS sobuoiconlai
        FROM public.DANG_KY_GOI dk
        JOIN public.GOI_DICH_VU g ON g.MaGoi = dk.MaGoi
        WHERE dk.MaHoaDon = $1
        ORDER BY dk.MaDangKy ASC
        `,
        [maHoaDon],
      ),
    ]);

    const isExpired = Boolean(inv.is_expired);

    return {
      maHoaDon: inv.mahoadon,
      transactionRef: `TXN-${inv.mahoadon}`,
      maChiNhanh: inv.machinhanh,
      tenChiNhanh: inv.tenchinhanh,
      ngayLap: iso(inv.ngaylap),
      expiresAt: iso(inv.expires_at),
      isExpired,
      canPay: inv.trangthai === 'Chưa thanh toán' && !isExpired,
      kenhLap: inv.kenhlap,
      hinhThucThanhToan: inv.hinhthucthanhtoan,
      tongTien: Number(inv.tongtien),
      giamGia: Number(inv.giamgia),
      thanhTien: Number(inv.thanhtien),
      trangThai: inv.trangthai,
      paymentMode,
      member: {
        maHoiVien: inv.mahoivien,
        hoTen: inv.hoten,
        tenHang: inv.tenhang,
      },
      serviceItems: svcRes.rows.map((s) => ({
        maGoi: s.magoi,
        tenGoi: s.tengoi,
        phanLoaiDichVu: s.phanloaidichvu,
        soLuong: s.soluong,
        donGia: Number(s.dongia),
        thanhTien: Number(s.thanhtien),
      })),
      productItems: prodRes.rows.map((p) => ({
        maSanPham: p.masanpham,
        tenSanPham: p.tensanpham,
        loaiSanPham: p.loaisanpham,
        soLuong: p.soluong,
        donGia: Number(p.dongia),
        thanhTien: Number(p.thanhtien),
      })),
      registrations: regRes.rows.map((r) => ({
        maDangKy: r.madangky,
        maGoi: r.magoi,
        tenGoi: r.tengoi,
        ngayBatDau: isoDate(r.ngaybatdau),
        ngayKetThuc: isoDate(r.ngayketthuc),
        trangThai: r.trangthai,
        soBuoiPTConLai: r.sobuoiconlai,
      })),
    };
  },

  async processPaymentCallback(params: {
    memberId: string;
    maHoaDon: string;
    status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';
  }): Promise<{ maHoaDon: string; trangThai: string; idempotent: boolean }> {
    return withTransaction(async (client) => {
      const invRes = await client.query<{
        mahoivien: string;
        machinhanh: string;
        trangthai: string;
        hinhthucthanhtoan: string;
        is_expired: boolean;
      }>(
        `
        SELECT MaHoiVien AS mahoivien, MaChiNhanh AS machinhanh,
               TrangThai AS trangthai, HinhThucThanhToan AS hinhthucthanhtoan,
               (TrangThai = 'Chưa thanh toán' AND LOCALTIMESTAMP > (NgayLap + INTERVAL '15 minutes')) AS is_expired
        FROM public.HOA_DON
        WHERE MaHoaDon = $1
        FOR UPDATE
        `,
        [params.maHoaDon],
      );
      const inv = invRes.rows[0];
      if (!inv) {
        throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${params.maHoaDon}`);
      }
      if (inv.mahoivien !== params.memberId) {
        throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thanh toán hóa đơn của hội viên khác');
      }

      if (inv.trangthai === 'Đã thanh toán') {
        return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: true };
      }

      if (inv.trangthai === 'Đã hủy') {
        if (params.status === 'CANCELLED') {
          return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: true };
        }
        throw new AppError(409, 'INVOICE_ALREADY_CANCELLED', 'Hóa đơn đã bị hủy, không thể thanh toán');
      }

      if (params.status === 'FAILED' || params.status === 'TIMEOUT') {
        return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: false };
      }

      if (params.status === 'CANCELLED') {
        await client.query('CALL public.sp_huy_hoa_don($1, $2, FALSE)', [
          params.maHoaDon,
          'Hội viên hủy giao dịch thanh toán trực tuyến',
        ]);
        return { maHoaDon: params.maHoaDon, trangThai: 'Đã hủy', idempotent: false };
      }

      if (inv.is_expired) {
        throw new AppError(
          410,
          'PAYMENT_SESSION_EXPIRED',
          'Phiên thanh toán đã quá thời hạn 15 phút. Vui lòng tạo lại phiên thanh toán.',
        );
      }

      const suspendedRes = await client.query<{ magoi: string }>(
        `
        SELECT ct.MaGoi AS magoi
        FROM public.CHI_TIET_DICH_VU ct
        JOIN public.DICH_VU_CHI_NHANH dvcn
          ON dvcn.MaGoi = ct.MaGoi AND dvcn.MaChiNhanh = $2
        WHERE ct.MaHoaDon = $1
          AND dvcn.TrangThai <> 'Đang hoạt động'
        LIMIT 1
        `,
        [params.maHoaDon, inv.machinhanh],
      );
      if (suspendedRes.rows[0]) {
        throw new AppError(
          422,
          'BRANCH_SERVICE_SUSPENDED',
          `Gói dịch vụ ${suspendedRes.rows[0].magoi} đã tạm ngừng cung cấp tại chi nhánh ${inv.machinhanh}`,
        );
      }

      try {
        await client.query('CALL public.sp_thanh_toan_hoa_don($1, $2)', [
          params.maHoaDon,
          inv.hinhthucthanhtoan,
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('không đủ') || msg.includes('Tồn kho')) {
          throw new AppError(
            409,
            'INSUFFICIENT_STOCK',
            'Sản phẩm trong đơn hàng không đủ tồn kho tại chi nhánh để hoàn tất thanh toán.',
          );
        }
        throw new AppError(409, 'PAYMENT_FAILED', 'Không thể hoàn tất thanh toán hóa đơn này.');
      }

      return { maHoaDon: params.maHoaDon, trangThai: 'Đã thanh toán', idempotent: false };
    });
  },

  async processExternalWebhook(params: {
    maHoaDon: string;
    status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';
    amount: number;
    paymentMethod: 'VNPay' | 'Thẻ';
    transactionRef: string;
  }): Promise<{ maHoaDon: string; trangThai: string; idempotent: boolean }> {
    return withTransaction(async (client) => {
      const invRes = await client.query<{
        mahoivien: string;
        machinhanh: string;
        trangthai: string;
        hinhthucthanhtoan: string;
        thanhtien: number;
        is_expired: boolean;
      }>(
        `
        SELECT MaHoiVien AS mahoivien, MaChiNhanh AS machinhanh,
               TrangThai AS trangthai, HinhThucThanhToan AS hinhthucthanhtoan,
               ThanhTien::float8 AS thanhtien,
               (TrangThai = 'Chưa thanh toán' AND LOCALTIMESTAMP > (NgayLap + INTERVAL '15 minutes')) AS is_expired
        FROM public.HOA_DON
        WHERE MaHoaDon = $1
        FOR UPDATE
        `,
        [params.maHoaDon],
      );
      const inv = invRes.rows[0];
      if (!inv) {
        throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${params.maHoaDon}`);
      }
      if (`TXN-${params.maHoaDon}` !== params.transactionRef) {
        throw new AppError(422, 'TRANSACTION_REF_MISMATCH', 'Mã tham chiếu giao dịch không khớp');
      }
      if (Math.round(Number(inv.thanhtien)) !== Math.round(params.amount)) {
        throw new AppError(422, 'AMOUNT_MISMATCH', 'Số tiền thanh toán không khớp với hóa đơn');
      }
      if (inv.hinhthucthanhtoan !== params.paymentMethod) {
        throw new AppError(422, 'PAYMENT_METHOD_MISMATCH', 'Phương thức thanh toán không khớp');
      }
      if (inv.trangthai === 'Đã thanh toán') {
        return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: true };
      }
      if (inv.trangthai === 'Đã hủy') {
        if (params.status === 'CANCELLED') {
          return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: true };
        }
        throw new AppError(409, 'INVOICE_ALREADY_CANCELLED', 'Hóa đơn đã bị hủy');
      }
      if (params.status === 'FAILED' || params.status === 'TIMEOUT') {
        return { maHoaDon: params.maHoaDon, trangThai: inv.trangthai, idempotent: false };
      }
      if (params.status === 'CANCELLED') {
        await client.query('CALL public.sp_huy_hoa_don($1, $2, FALSE)', [
          params.maHoaDon,
          'Webhook hủy giao dịch thanh toán trực tuyến',
        ]);
        return { maHoaDon: params.maHoaDon, trangThai: 'Đã hủy', idempotent: false };
      }
      if (inv.is_expired) {
        throw new AppError(410, 'PAYMENT_SESSION_EXPIRED', 'Phiên thanh toán đã hết hạn');
      }

      await client.query('CALL public.sp_thanh_toan_hoa_don($1, $2)', [
        params.maHoaDon,
        inv.hinhthucthanhtoan,
      ]);
      return { maHoaDon: params.maHoaDon, trangThai: 'Đã thanh toán', idempotent: false };
    });
  },

  async retryPendingPayment(params: {
    memberId: string;
    maHoaDon: string;
    paymentMethod?: 'VNPay' | 'Thẻ' | undefined;
  }): Promise<MemberInvoiceDetailDto> {
    const detail = await this.getMemberInvoiceDetail(params.memberId, params.maHoaDon);
    if (detail.trangThai === 'Đã thanh toán') {
      throw new AppError(409, 'INVOICE_ALREADY_PAID', 'Hóa đơn đã được thanh toán trước đó');
    }
    if (detail.trangThai === 'Đã hủy') {
      throw new AppError(409, 'INVOICE_ALREADY_CANCELLED', 'Hóa đơn đã bị hủy, vui lòng tạo đơn hàng mới');
    }

    // Re-check branch service status & stock before allowing retry
    for (const s of detail.serviceItems) {
      const svcCheck = await dbPool.query<{ trangthai: string }>(
        `SELECT COALESCE(TrangThai, 'Đang hoạt động') AS trangthai FROM public.DICH_VU_CHI_NHANH WHERE MaChiNhanh = $1 AND MaGoi = $2`,
        [detail.maChiNhanh, s.maGoi],
      );
      if (svcCheck.rows[0]?.trangthai && svcCheck.rows[0].trangthai !== 'Đang hoạt động') {
        throw new AppError(
          422,
          'BRANCH_SERVICE_SUSPENDED',
          `Gói dịch vụ ${s.tenGoi} đang tạm ngừng cung cấp tại chi nhánh ${detail.maChiNhanh}`,
        );
      }
    }

    for (const pr of detail.productItems) {
      const stockCheck = await dbPool.query<{ soluongton: number }>(
        `SELECT COALESCE(SoLuongTon, 0)::int AS soluongton FROM public.TON_KHO WHERE MaChiNhanh = $1 AND MaSanPham = $2`,
        [detail.maChiNhanh, pr.maSanPham],
      );
      if ((stockCheck.rows[0]?.soluongton ?? 0) < pr.soLuong) {
        throw new AppError(
          409,
          'INSUFFICIENT_STOCK',
          `Sản phẩm ${pr.tenSanPham} không đủ tồn kho tại chi nhánh ${detail.maChiNhanh}`,
        );
      }
    }

    await dbPool.query(
      'UPDATE public.HOA_DON SET HinhThucThanhToan = COALESCE($2, HinhThucThanhToan), NgayLap = CURRENT_TIMESTAMP WHERE MaHoaDon = $1 AND TrangThai = $3',
      [params.maHoaDon, params.paymentMethod ?? null, 'Chưa thanh toán'],
    );

    return this.getMemberInvoiceDetail(params.memberId, params.maHoaDon);
  },

  async cancelPendingPayment(params: {
    memberId: string;
    maHoaDon: string;
  }): Promise<{ maHoaDon: string; trangThai: string }> {
    const res = await this.processPaymentCallback({
      memberId: params.memberId,
      maHoaDon: params.maHoaDon,
      status: 'CANCELLED',
    });
    return { maHoaDon: res.maHoaDon, trangThai: res.trangThai };
  },

  async getPtOptions(memberId: string): Promise<MemberPtOptionsDto> {
    const [branchRes, pkgRes, trainerRes] = await Promise.all([
      dbPool.query<{ machinhanh: string; tenchinhanh: string; pt_status: string }>(`
        SELECT DISTINCT ON (cn.MaChiNhanh)
          cn.MaChiNhanh AS machinhanh,
          cn.TenChiNhanh AS tenchinhanh,
          COALESCE(dvcn.TrangThai, 'Đang hoạt động') AS pt_status
        FROM public.CHI_NHANH cn
        LEFT JOIN public.DICH_VU_CHI_NHANH dvcn ON dvcn.MaChiNhanh = cn.MaChiNhanh
        LEFT JOIN public.GOI_DICH_VU g ON g.MaGoi = dvcn.MaGoi AND g.PhanLoaiDichVu = 'PT 1-1'
        WHERE cn.TrangThai = 'Đang hoạt động'
        ORDER BY cn.MaChiNhanh ASC, dvcn.TrangThai ASC NULLS LAST
      `),
      dbPool.query<{
        madangky: string;
        magoi: string;
        tengoi: string;
        phanloaidichvu: string;
        ngaybatdau: Date | string;
        ngayketthuc: Date | string;
        trangthai: string;
        sobuoiptconlai: number | null;
      }>(
        `
        SELECT
          d.MaDangKy AS madangky,
          d.MaGoi AS magoi,
          g.TenGoi AS tengoi,
          g.PhanLoaiDichVu AS phanloaidichvu,
          d.NgayBatDau AS ngaybatdau,
          d.NgayKetThuc AS ngayketthuc,
          d.TrangThai AS trangthai,
          d.SoBuoiConLai AS sobuoiptconlai
        FROM public.DANG_KY_GOI d
        JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        WHERE d.MaHoiVien = $1
          AND d.TrangThai = 'Đang hiệu lực'
          AND g.PhanLoaiDichVu = 'PT 1-1'
          AND COALESCE(d.SoBuoiConLai, 0) > 0
          AND CURRENT_DATE BETWEEN d.NgayBatDau AND d.NgayKetThuc
        ORDER BY d.NgayKetThuc ASC
        `,
        [memberId],
      ),
      dbPool.query<{ manhanvien: string; machinhanh: string; hoten: string }>(`
        SELECT MaNhanVien AS manhanvien, MaChiNhanh AS machinhanh, HoTen AS hoten
        FROM public.NHAN_VIEN
        WHERE LoaiNhanVien = 'HLV'
        ORDER BY MaChiNhanh ASC, HoTen ASC
      `),
    ]);

    return {
      branches: branchRes.rows.map((r) => ({
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        ptServiceStatus: r.pt_status,
      })),
      packages: pkgRes.rows.map((r) => ({
        maDangKy: r.madangky,
        maGoi: r.magoi,
        tenGoi: r.tengoi,
        phanLoaiDichVu: r.phanloaidichvu,
        ngayBatDau: isoDate(r.ngaybatdau),
        ngayKetThuc: isoDate(r.ngayketthuc),
        trangThai: r.trangthai,
        soBuoiPTConLai: r.sobuoiptconlai !== null ? Number(r.sobuoiptconlai) : null,
      })),
      trainers: trainerRes.rows.map((r) => ({
        maNhanVien: r.manhanvien,
        maChiNhanh: r.machinhanh,
        hoTen: r.hoten,
      })),
    };
  },

  async getPtSlots(params: {
    branchId: string;
    staffId: string;
    date: string;
  }): Promise<MemberPtSlotDto[]> {
    const jsDay = new Date(`${params.date}T00:00:00Z`).getUTCDay();
    const thuTrongTuan = jsDay === 0 ? 8 : jsDay + 1;

    const [schedRes, bookedRes] = await Promise.all([
      dbPool.query<{ giobatdau: string; gioketthuc: string }>(
        `
        SELECT GioBatDau::text AS giobatdau, GioKetThuc::text AS gioketthuc
        FROM public.LICH_LAM_VIEC_PT
        WHERE MaNhanVien = $1
          AND MaChiNhanh = $2
          AND ThuTrongTuan = $3
          AND TrangThai = 'Đang áp dụng'
        ORDER BY GioBatDau ASC
        `,
        [params.staffId, params.branchId, thuTrongTuan],
      ),
      dbPool.query<{ batdau: string; ketthuc: string }>(
        `
        SELECT BatDau::text AS batdau, KetThuc::text AS ketthuc
        FROM public.LICH_HEN_PT
        WHERE MaNhanVien = $1
          AND NgayTap = $2::date
          AND TrangThai = 'Đã đặt'
        `,
        [params.staffId, params.date],
      ),
    ]);

    const slots: MemberPtSlotDto[] = [];
    for (const shift of schedRes.rows) {
      const startHour = Number(shift.giobatdau.slice(0, 2));
      const endHour = Number(shift.gioketthuc.slice(0, 2));
      for (let h = startHour; h < endHour; h += 1) {
        const batDau = `${String(h).padStart(2, '0')}:00`;
        const ketThuc = `${String(h + 1).padStart(2, '0')}:00`;
        const overlaps = bookedRes.rows.some((b) => {
          const bStart = b.batdau.slice(0, 5);
          const bEnd = b.ketthuc.slice(0, 5);
          return batDau < bEnd && ketThuc > bStart;
        });
        slots.push({ batDau, ketThuc, available: !overlaps });
      }
    }

    return slots;
  },

  async bookPtAppointment(params: {
    memberId: string;
    maDangKy: string;
    maNhanVien: string;
    maChiNhanh: string;
    ngayTap: string;
    batDau: string;
    ketThuc: string;
  }): Promise<{ maLichHen: string }> {
    const pkgCheck = await dbPool.query<{ mahoivien: string }>(
      'SELECT MaHoiVien AS mahoivien FROM public.DANG_KY_GOI WHERE MaDangKy = $1',
      [params.maDangKy],
    );
    if (!pkgCheck.rows[0]) {
      throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Không tìm thấy đăng ký gói PT');
    }
    if (pkgCheck.rows[0].mahoivien !== params.memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ có thể đặt lịch bằng gói tập của chính mình');
    }

    const maLichHen = generateEntityId('LH', 20);
    await dbPool.query(
      'CALL public.sp_dat_lich_hen_pt($1, $2, $3, $4, $5::date, $6::time, $7::time)',
      [
        maLichHen,
        params.memberId,
        params.maNhanVien,
        params.maChiNhanh,
        params.ngayTap,
        params.batDau,
        params.ketThuc,
      ],
    );

    return { maLichHen };
  },

  async reschedulePtAppointment(params: {
    memberId: string;
    maLichHen: string;
    maChiNhanh: string;
    maNhanVien: string;
    ngayTap: string;
    batDau: string;
    ketThuc: string;
  }): Promise<void> {
    const existing = await dbPool.query<{ mahoivien: string; trangthai: string }>(
      'SELECT MaHoiVien AS mahoivien, TrangThai AS trangthai FROM public.LICH_HEN_PT WHERE MaLichHen = $1',
      [params.maLichHen],
    );
    if (!existing.rows[0]) {
      throw new AppError(404, 'APPOINTMENT_NOT_FOUND', 'Không tìm thấy lịch hẹn PT');
    }
    if (existing.rows[0].mahoivien !== params.memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Không có quyền dời lịch hẹn của hội viên khác');
    }
    if (existing.rows[0].trangthai !== 'Đã đặt') {
      throw new AppError(409, 'INVALID_APPOINTMENT_STATE', 'Chỉ có thể dời lịch hẹn đang ở trạng thái Đã đặt');
    }

    await dbPool.query(
      'CALL public.sp_doi_lich_hen_pt($1, $2, $3, $4::date, $5::time, $6::time)',
      [
        params.maLichHen,
        params.maChiNhanh,
        params.maNhanVien,
        params.ngayTap,
        params.batDau,
        params.ketThuc,
      ],
    );
  },

  async cancelPtAppointment(memberId: string, maLichHen: string): Promise<void> {
    const existing = await dbPool.query<{ mahoivien: string; trangthai: string }>(
      'SELECT MaHoiVien AS mahoivien, TrangThai AS trangthai FROM public.LICH_HEN_PT WHERE MaLichHen = $1',
      [maLichHen],
    );
    if (!existing.rows[0]) {
      throw new AppError(404, 'APPOINTMENT_NOT_FOUND', 'Không tìm thấy lịch hẹn PT');
    }
    if (existing.rows[0].mahoivien !== memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Không có quyền hủy lịch hẹn của hội viên khác');
    }
    if (existing.rows[0].trangthai !== 'Đã đặt') {
      throw new AppError(409, 'INVALID_APPOINTMENT_STATE', 'Chỉ có thể hủy lịch hẹn đang ở trạng thái Đã đặt');
    }

    await dbPool.query(
      "UPDATE public.LICH_HEN_PT SET TrangThai = 'Hủy' WHERE MaLichHen = $1",
      [maLichHen],
    );
  },

  async getCheckinHistory(params: {
    memberId: string;
    branchId?: string | undefined;
    from?: string | undefined;
    to?: string | undefined;
    page: number;
    limit: number;
  }): Promise<{ items: MemberHistoryCheckinDto[]; total: number }> {
    const conditions = ['ci.MaHoiVien = $1'];
    const values: unknown[] = [params.memberId];

    if (params.branchId) {
      values.push(params.branchId);
      conditions.push(`ci.MaChiNhanh = $${values.length}`);
    }
    if (params.from) {
      values.push(params.from);
      conditions.push(`ci.ThoiGianVao >= $${values.length}::timestamp`);
    }
    if (params.to) {
      values.push(params.to);
      conditions.push(`ci.ThoiGianVao <= $${values.length}::timestamp`);
    }

    const offset = (params.page - 1) * params.limit;
    values.push(params.limit, offset);

    const sql = `
      SELECT
        ci.MaCheckIn AS macheckin,
        ci.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        ci.ThoiGianVao AS thoigianvao,
        ci.ThoiGianRa AS thoigianra,
        ci.CuaKiemSoat AS cuakiemsoat,
        COUNT(*) OVER()::int AS total_count
      FROM public.CHECK_IN ci
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = ci.MaChiNhanh
      WHERE ${conditions.join(' AND ')}
      ORDER BY ci.ThoiGianVao DESC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    const res = await dbPool.query<{
      macheckin: string;
      machinhanh: string;
      tenchinhanh: string;
      thoigianvao: Date | string;
      thoigianra: Date | string | null;
      cuakiemsoat: string;
      total_count: number;
    }>(sql, values);

    return {
      total: res.rows[0]?.total_count ?? 0,
      items: res.rows.map((r) => {
        const startMs = new Date(r.thoigianvao).getTime();
        const endMs = r.thoigianra ? new Date(r.thoigianra).getTime() : null;
        const durationMinutes =
          endMs !== null && !Number.isNaN(startMs) && !Number.isNaN(endMs)
            ? Math.max(0, Math.round((endMs - startMs) / 60_000))
            : null;
        return {
          maCheckIn: r.macheckin,
          maChiNhanh: r.machinhanh,
          tenChiNhanh: r.tenchinhanh,
          thoiGianVao: iso(r.thoigianvao),
          thoiGianRa: r.thoigianra ? iso(r.thoigianra) : null,
          durationMinutes,
          cuaKiemSoat: r.cuakiemsoat,
        };
      }),
    };
  },

  async getPtHistory(params: {
    memberId: string;
    page: number;
    limit: number;
  }): Promise<{ items: MemberHistoryPtDto[]; total: number }> {
    const offset = (params.page - 1) * params.limit;
    const res = await dbPool.query<{
      malichhen: string;
      madangky: string | null;
      machinhanh: string;
      tenchinhanh: string;
      manhanvien: string;
      tenhlv: string;
      ngaytap: Date | string;
      batdau: string;
      ketthuc: string;
      trangthai: string;
      diemdanhgia: number | null;
      nhanxet: string | null;
      total_count: number;
    }>(
      `
      SELECT
        lh.MaLichHen AS malichhen,
        lh.MaDangKy AS madangky,
        lh.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        lh.MaNhanVien AS manhanvien,
        nv.HoTen AS tenhlv,
        lh.NgayTap AS ngaytap,
        lh.BatDau::text AS batdau,
        lh.KetThuc::text AS ketthuc,
        lh.TrangThai AS trangthai,
        lh.DiemDanhGia AS diemdanhgia,
        lh.NhanXet AS nhanxet,
        COUNT(*) OVER()::int AS total_count
      FROM public.LICH_HEN_PT lh
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = lh.MaChiNhanh
      JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = lh.MaNhanVien
      WHERE lh.MaHoiVien = $1
      ORDER BY lh.NgayTap DESC, lh.BatDau DESC
      LIMIT $2 OFFSET $3
      `,
      [params.memberId, params.limit, offset],
    );

    return {
      total: res.rows[0]?.total_count ?? 0,
      items: res.rows.map((r) => ({
        maLichHen: r.malichhen,
        maDangKy: r.madangky,
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        maNhanVien: r.manhanvien,
        tenHlv: r.tenhlv,
        ngayTap: isoDate(r.ngaytap),
        batDau: r.batdau.slice(0, 5),
        ketThuc: r.ketthuc.slice(0, 5),
        trangThai: r.trangthai,
        diemDanhGia: r.diemdanhgia !== null ? Number(r.diemdanhgia) : null,
        nhanXet: r.nhanxet,
        canReview: r.trangthai === 'Đã hoàn thành' && r.diemdanhgia === null,
      })),
    };
  },

  async getInvoiceHistory(params: {
    memberId: string;
    page: number;
    limit: number;
  }): Promise<{ items: MemberHistoryInvoiceDto[]; total: number }> {
    const offset = (params.page - 1) * params.limit;
    const res = await dbPool.query<{
      mahoadon: string;
      machinhanh: string;
      tenchinhanh: string;
      ngaylap: Date | string;
      tongtien: number;
      giamgia: number;
      thanhtien: number;
      kenhlap: string;
      hinhthucthanhtoan: string;
      trangthai: string;
      items_summary: string[] | null;
      total_count: number;
    }>(
      `
      SELECT
        hd.MaHoaDon AS mahoadon,
        hd.MaChiNhanh AS machinhanh,
        cn.TenChiNhanh AS tenchinhanh,
        hd.NgayLap AT TIME ZONE current_setting('TimeZone') AS ngaylap,
        hd.TongTien::float8 AS tongtien,
        hd.GiamGia::float8 AS giamgia,
        hd.ThanhTien::float8 AS thanhtien,
        hd.KenhLap AS kenhlap,
        hd.HinhThucThanhToan AS hinhthucthanhtoan,
        hd.TrangThai AS trangthai,
        ARRAY(
          SELECT g.TenGoi || ' x' || ctdv.SoLuong
          FROM public.CHI_TIET_DICH_VU ctdv
          JOIN public.GOI_DICH_VU g ON g.MaGoi = ctdv.MaGoi
          WHERE ctdv.MaHoaDon = hd.MaHoaDon
          UNION ALL
          SELECT sp.TenSanPham || ' x' || ctsp.SoLuong
          FROM public.CHI_TIET_SAN_PHAM ctsp
          JOIN public.SAN_PHAM sp ON sp.MaSanPham = ctsp.MaSanPham
          WHERE ctsp.MaHoaDon = hd.MaHoaDon
        ) AS items_summary,
        COUNT(*) OVER()::int AS total_count
      FROM public.HOA_DON hd
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = hd.MaChiNhanh
      WHERE hd.MaHoiVien = $1
      ORDER BY hd.NgayLap DESC
      LIMIT $2 OFFSET $3
      `,
      [params.memberId, params.limit, offset],
    );

    return {
      total: res.rows[0]?.total_count ?? 0,
      items: res.rows.map((r) => ({
        maHoaDon: r.mahoadon,
        maChiNhanh: r.machinhanh,
        tenChiNhanh: r.tenchinhanh,
        ngayLap: iso(r.ngaylap),
        tongTien: Number(r.tongtien),
        giamGia: Number(r.giamgia),
        thanhTien: Number(r.thanhtien),
        kenhLap: r.kenhlap,
        hinhThucThanhToan: r.hinhthucthanhtoan,
        trangThai: r.trangthai,
        itemsSummary: r.items_summary ?? [],
      })),
    };
  },

  async submitPtReview(params: {
    memberId: string;
    maLichHen: string;
    diemDanhGia: number;
    nhanXet?: string | undefined;
  }): Promise<void> {
    const existing = await dbPool.query<{
      mahoivien: string;
      trangthai: string;
      diemdanhgia: number | null;
    }>(
      `
      SELECT MaHoiVien AS mahoivien, TrangThai AS trangthai, DiemDanhGia AS diemdanhgia
      FROM public.LICH_HEN_PT
      WHERE MaLichHen = $1
      `,
      [params.maLichHen],
    );
    const row = existing.rows[0];
    if (!row) {
      throw new AppError(404, 'APPOINTMENT_NOT_FOUND', 'Không tìm thấy lịch hẹn PT');
    }
    if (row.mahoivien !== params.memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ có thể đánh giá buổi tập của chính mình');
    }
    if (row.trangthai !== 'Đã hoàn thành') {
      throw new AppError(422, 'SESSION_NOT_COMPLETED', 'Chỉ có thể đánh giá buổi tập đã hoàn thành');
    }
    if (row.diemdanhgia !== null) {
      throw new AppError(409, 'ALREADY_REVIEWED', 'Buổi tập này đã được đánh giá trước đó');
    }

    await dbPool.query(
      'UPDATE public.LICH_HEN_PT SET DiemDanhGia = $2, NhanXet = $3 WHERE MaLichHen = $1',
      [params.maLichHen, params.diemDanhGia, params.nhanXet?.trim() || null],
    );
  },
};

