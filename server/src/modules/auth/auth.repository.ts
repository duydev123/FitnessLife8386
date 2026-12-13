import { authPool, dbPool, withAuthTransaction, withTransaction } from '../../config/database.js';
import type { UserRole } from '../../types/roles.js';

export interface AccountRow {
  mataikhoan: string;
  email: string;
  passwordhash: string | null;
  vaitro: UserRole;
  mahoivien: string | null;
  manhanvien: string | null;
  emaildaxacthuc: boolean;
  trangthai: 'Chờ xác thực' | 'Hoạt động' | 'Tạm khóa';
  hv_hoten: string | null;
  nv_hoten: string | null;
  nv_machinhanh: string | null;
  cn_tenchinhanh: string | null;
}

export interface KioskDeviceRow {
  mathietbi: string;
  machinhanh: string;
  tenthietbi: string;
  cuakiemsoat: string;
  devicesecrethash: string;
  trangthai: 'Hoạt động' | 'Vô hiệu hóa';
  tenchinhanh: string;
  cn_trangthai: string;
}

const ACCOUNT_SELECT = `
  SELECT
    tk.MaTaiKhoan AS mataikhoan,
    tk.Email AS email,
    tk.PasswordHash AS passwordhash,
    tk.VaiTro AS vaitro,
    tk.MaHoiVien AS mahoivien,
    tk.MaNhanVien AS manhanvien,
    tk.EmailDaXacThuc AS emaildaxacthuc,
    tk.TrangThai AS trangthai,
    hv.HoTen AS hv_hoten,
    nv.HoTen AS nv_hoten,
    nv.MaChiNhanh AS nv_machinhanh,
    cn.TenChiNhanh AS cn_tenchinhanh
  FROM public.TAI_KHOAN tk
  LEFT JOIN public.HOI_VIEN hv ON hv.MaHoiVien = tk.MaHoiVien
  LEFT JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = tk.MaNhanVien
  LEFT JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = nv.MaChiNhanh
`;

export const authRepository = {
  async findAccountByEmail(email: string): Promise<AccountRow | null> {
    const res = await authPool.query<AccountRow>(
      `${ACCOUNT_SELECT} WHERE LOWER(TRIM(tk.Email)) = LOWER(TRIM($1))`,
      [email],
    );
    return res.rows[0] ?? null;
  },

  async findAccountById(maTaiKhoan: string): Promise<AccountRow | null> {
    const res = await authPool.query<AccountRow>(
      `${ACCOUNT_SELECT} WHERE tk.MaTaiKhoan = $1`,
      [maTaiKhoan],
    );
    return res.rows[0] ?? null;
  },

  async createGoogleMemberAccount(params: {
    maTaiKhoan: string;
    email: string;
    passwordHash: string;
  }): Promise<void> {
    await authPool.query(
      `
      INSERT INTO public.TAI_KHOAN (
        MaTaiKhoan, Email, PasswordHash, VaiTro, EmailDaXacThuc, TrangThai
      ) VALUES ($1, $2, $3, 'member', TRUE, 'Hoạt động')
      `,
      [params.maTaiKhoan, params.email, params.passwordHash],
    );
  },

  async activateGoogleVerifiedAccount(maTaiKhoan: string): Promise<void> {
    await authPool.query(
      `
      UPDATE public.TAI_KHOAN
      SET EmailDaXacThuc = TRUE,
          TrangThai = 'Hoạt động'
      WHERE MaTaiKhoan = $1
      `,
      [maTaiKhoan],
    );
  },

  async registerMemberAccount(params: {
    maTaiKhoan: string;
    email: string;
    passwordHash: string;
    maToken: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await authPool.query(
      'CALL public.sp_auth_dang_ky_hoi_vien($1, $2, $3, $4, $5, $6::timestamp)',
      [
        params.maTaiKhoan,
        params.email,
        params.passwordHash,
        params.maToken,
        params.tokenHash,
        params.expiresAt.toISOString(),
      ],
    );
  },

  async consumeVerificationToken(params: {
    tokenHash: string;
    loaiToken: 'EMAIL_VERIFY' | 'PASSWORD_RESET';
  }): Promise<{ p_success: boolean; p_mataikhoan: string | null; p_code: string }> {
    const res = await authPool.query<{
      p_success: boolean;
      p_mataikhoan: string | null;
      p_code: string;
    }>('CALL public.sp_auth_xac_thuc_token($1, $2, NULL, NULL, NULL)', [
      params.tokenHash,
      params.loaiToken,
    ]);
    return res.rows[0]!;
  },

  async createSession(params: {
    maPhien: string;
    maTaiKhoan: string;
    refreshTokenHash: string;
    ip?: string | undefined;
    userAgent?: string | undefined;
    expiresAt: Date;
  }): Promise<void> {
    await withAuthTransaction(async (client) => {
      await client.query(
        `
        INSERT INTO public.PHIEN_DANG_NHAP (
          MaPhien, MaTaiKhoan, RefreshTokenHash, DiaChiIP, UserAgent, HetHanLuc
        ) VALUES ($1, $2, $3, $4, $5, $6::timestamp)
        `,
        [
          params.maPhien,
          params.maTaiKhoan,
          params.refreshTokenHash,
          params.ip ?? null,
          params.userAgent?.slice(0, 255) ?? null,
          params.expiresAt.toISOString(),
        ],
      );

      await client.query(
        'UPDATE public.TAI_KHOAN SET LanDangNhapCuoi = CURRENT_TIMESTAMP WHERE MaTaiKhoan = $1',
        [params.maTaiKhoan],
      );
    });
  },

  async rotateRefreshToken(params: {
    oldRefreshTokenHash: string;
    maPhienMoi: string;
    newRefreshTokenHash: string;
    expiresAt: Date;
    ip?: string | undefined;
    userAgent?: string | undefined;
  }): Promise<{ p_success: boolean; p_mataikhoan: string | null; p_code: string }> {
    const res = await authPool.query<{
      p_success: boolean;
      p_mataikhoan: string | null;
      p_code: string;
    }>(
      'CALL public.sp_auth_xoay_refresh_token($1, $2, $3, $4::timestamp, $5, $6, NULL, NULL, NULL)',
      [
        params.oldRefreshTokenHash,
        params.maPhienMoi,
        params.newRefreshTokenHash,
        params.expiresAt.toISOString(),
        params.ip ?? null,
        params.userAgent?.slice(0, 255) ?? null,
      ],
    );
    return res.rows[0]!;
  },

  async revokeSessionById(maPhien: string, reason = 'LOGOUT'): Promise<void> {
    await authPool.query('CALL public.sp_auth_thu_hoi_phien($1, $2)', [maPhien, reason]);
  },

  async revokeSessionByRefreshHash(refreshTokenHash: string, reason = 'LOGOUT'): Promise<void> {
    await authPool.query(
      `
      UPDATE public.PHIEN_DANG_NHAP
      SET ThuHoiLuc = CURRENT_TIMESTAMP, LyDoThuHoi = $2
      WHERE RefreshTokenHash = $1 AND ThuHoiLuc IS NULL
      `,
      [refreshTokenHash, reason],
    );
  },

  async createEmailVerificationToken(params: {
    maToken: string;
    maTaiKhoan: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await authPool.query(
      `
      INSERT INTO public.TOKEN_XAC_THUC (MaToken, MaTaiKhoan, LoaiToken, TokenHash, HetHanLuc)
      VALUES ($1, $2, 'EMAIL_VERIFY', $3, $4::timestamp)
      `,
      [params.maToken, params.maTaiKhoan, params.tokenHash, params.expiresAt.toISOString()],
    );
  },

  async createPasswordResetToken(params: {
    maToken: string;
    maTaiKhoan: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await authPool.query(
      `
      INSERT INTO public.TOKEN_XAC_THUC (MaToken, MaTaiKhoan, LoaiToken, TokenHash, HetHanLuc)
      VALUES ($1, $2, 'PASSWORD_RESET', $3, $4::timestamp)
      `,
      [params.maToken, params.maTaiKhoan, params.tokenHash, params.expiresAt.toISOString()],
    );
  },

  async updatePasswordAndRevokeSessions(maTaiKhoan: string, newPasswordHash: string): Promise<void> {
    await withAuthTransaction(async (client) => {
      await client.query(
        'UPDATE public.TAI_KHOAN SET PasswordHash = $2 WHERE MaTaiKhoan = $1',
        [maTaiKhoan, newPasswordHash],
      );
      await client.query(
        `
        UPDATE public.PHIEN_DANG_NHAP
        SET ThuHoiLuc = CURRENT_TIMESTAMP, LyDoThuHoi = 'PASSWORD_RESET'
        WHERE MaTaiKhoan = $1 AND ThuHoiLuc IS NULL
        `,
        [maTaiKhoan],
      );
    });
  },

  async createAndLinkMemberProfile(params: {
    maTaiKhoan: string;
    maHoiVien: string;
    email: string;
    hoTen: string;
    sdt: string;
    cccd: string;
    gioiTinh: 'Nam' | 'Nữ';
    ngaySinh: string;
  }): Promise<void> {
    await withTransaction(async (client) => {
      await client.query(
        `
        INSERT INTO public.HOI_VIEN (
          MaHoiVien, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy
        ) VALUES ($1, $2, $3, $4, $5, $6, $7::date, CURRENT_DATE)
        `,
        [
          params.maHoiVien,
          params.hoTen,
          params.sdt,
          params.email,
          params.cccd,
          params.gioiTinh,
          params.ngaySinh,
        ],
      );
    });

    try {
      await authPool.query('CALL public.sp_auth_lien_ket_hoi_vien($1, $2)', [
        params.maTaiKhoan,
        params.maHoiVien,
      ]);
    } catch (err) {
      await dbPool.query('DELETE FROM public.HOI_VIEN WHERE MaHoiVien = $1', [params.maHoiVien]).catch(() => undefined);
      throw err;
    }
  },

  async findKioskDevice(maThietBi: string): Promise<KioskDeviceRow | null> {
    const res = await authPool.query<KioskDeviceRow>(
      `
      SELECT
        tb.MaThietBi AS mathietbi,
        tb.MaChiNhanh AS machinhanh,
        tb.TenThietBi AS tenthietbi,
        tb.CuaKiemSoat AS cuakiemsoat,
        tb.DeviceSecretHash AS devicesecrethash,
        tb.TrangThai AS trangthai,
        cn.TenChiNhanh AS tenchinhanh,
        cn.TrangThai AS cn_trangthai
      FROM public.THIET_BI_KIOSK tb
      JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = tb.MaChiNhanh
      WHERE tb.MaThietBi = $1
      `,
      [maThietBi],
    );
    return res.rows[0] ?? null;
  },

  async touchKioskActivity(maThietBi: string): Promise<void> {
    await authPool.query(
      'UPDATE public.THIET_BI_KIOSK SET HoatDongCuoi = CURRENT_TIMESTAMP WHERE MaThietBi = $1',
      [maThietBi],
    );
  },

  async getBranchName(branchId: string): Promise<string | undefined> {
    const res = await dbPool.query<{ branchName: string }>(
      'SELECT TenChiNhanh AS "branchName" FROM public.CHI_NHANH WHERE MaChiNhanh = $1',
      [branchId],
    );
    return res.rows[0]?.branchName;
  },
};
