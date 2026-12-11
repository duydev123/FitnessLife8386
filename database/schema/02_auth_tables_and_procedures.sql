-- ============================================================================
-- FitnessLife8386 — Phase 2.4 (Phase A): Authentication Database Schema
-- File: database/step8_auth_schema.sql
-- Target: PostgreSQL 16 (Additive migration, idempotent where safe)
-- Reference: docs/AUTH_SCHEMA_PROPOSAL.md (DEC-07)
-- ============================================================================

-- 1. TAI_KHOAN: Core login accounts separated from HOI_VIEN / NHAN_VIEN domain tables
CREATE TABLE IF NOT EXISTS public.TAI_KHOAN (
    MaTaiKhoan      VARCHAR(25)  PRIMARY KEY,
    Email           VARCHAR(100) NOT NULL,
    PasswordHash    VARCHAR(255) NULL,
    VaiTro          VARCHAR(30)  NOT NULL,
    MaHoiVien       VARCHAR(15)  NULL UNIQUE
                    REFERENCES public.HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE SET NULL,
    MaNhanVien      VARCHAR(15)  NULL UNIQUE
                    REFERENCES public.NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE SET NULL,
    EmailDaXacThuc  BOOLEAN      NOT NULL DEFAULT FALSE,
    TrangThai       VARCHAR(20)  NOT NULL DEFAULT 'Chờ xác thực',
    NgayTao         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    LanDangNhapCuoi TIMESTAMP    NULL,
    NgayCapNhat     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT CK_TK_Email_Format
        CHECK (Email = LOWER(TRIM(Email)) AND Email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT CK_TK_VaiTro
        CHECK (VaiTro IN ('member', 'front_desk', 'personal_trainer', 'branch_manager', 'headquarters')),
    CONSTRAINT CK_TK_TrangThai
        CHECK (TrangThai IN ('Chờ xác thực', 'Hoạt động', 'Tạm khóa')),
    CONSTRAINT CK_TK_LienKet
        CHECK (
            (VaiTro = 'member' AND MaNhanVien IS NULL)
            OR (VaiTro IN ('front_desk', 'personal_trainer', 'branch_manager') AND MaHoiVien IS NULL AND MaNhanVien IS NOT NULL)
            OR (VaiTro = 'headquarters' AND MaHoiVien IS NULL)
        )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_taikhoan_email_lower
    ON public.TAI_KHOAN (LOWER(TRIM(Email)));

CREATE INDEX IF NOT EXISTS idx_taikhoan_vaitro_trangthai
    ON public.TAI_KHOAN (VaiTro, TrangThai);

-- 2. OAUTH_LIEN_KET: External OAuth identities (e.g. Google OAuth sub claim)
CREATE TABLE IF NOT EXISTS public.OAUTH_LIEN_KET (
    MaLienKet       VARCHAR(30)  PRIMARY KEY,
    MaTaiKhoan      VARCHAR(25)  NOT NULL
                    REFERENCES public.TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE,
    NhaCungCap      VARCHAR(20)  NOT NULL,
    ProviderUserId  VARCHAR(128) NOT NULL,
    Email           VARCHAR(100) NOT NULL,
    NgayLienKet     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT CK_OAUTH_NhaCungCap
        CHECK (NhaCungCap IN ('google')),
    CONSTRAINT CK_OAUTH_Email_Norm
        CHECK (Email = LOWER(TRIM(Email)) AND Email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT UQ_OAUTH_Provider_User
        UNIQUE (NhaCungCap, ProviderUserId),
    CONSTRAINT UQ_OAUTH_TK_Provider
        UNIQUE (MaTaiKhoan, NhaCungCap)
);

CREATE INDEX IF NOT EXISTS idx_oauth_taikhoan
    ON public.OAUTH_LIEN_KET (MaTaiKhoan);

-- 3. TOKEN_XAC_THUC: Single-use hashed email verification and password reset tokens
CREATE TABLE IF NOT EXISTS public.TOKEN_XAC_THUC (
    MaToken         VARCHAR(36)  PRIMARY KEY,
    MaTaiKhoan      VARCHAR(25)  NOT NULL
                    REFERENCES public.TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE,
    LoaiToken       VARCHAR(30)  NOT NULL,
    TokenHash       VARCHAR(255) NOT NULL UNIQUE,
    NgayTao         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    HetHanLuc       TIMESTAMP    NOT NULL,
    DaSuDungLuc     TIMESTAMP    NULL,

    CONSTRAINT CK_TXT_LoaiToken
        CHECK (LoaiToken IN ('EMAIL_VERIFY', 'PASSWORD_RESET')),
    CONSTRAINT CK_TXT_ThoiGian
        CHECK (HetHanLuc > NgayTao AND (DaSuDungLuc IS NULL OR DaSuDungLuc >= NgayTao))
);

CREATE INDEX IF NOT EXISTS idx_token_taikhoan_loai
    ON public.TOKEN_XAC_THUC (MaTaiKhoan, LoaiToken, HetHanLuc);

-- 4. PHIEN_DANG_NHAP: Persisted refresh-token sessions for rotation & revocation
CREATE TABLE IF NOT EXISTS public.PHIEN_DANG_NHAP (
    MaPhien           VARCHAR(36)  PRIMARY KEY,
    MaTaiKhoan        VARCHAR(25)  NOT NULL
                      REFERENCES public.TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE,
    RefreshTokenHash  VARCHAR(255) NOT NULL UNIQUE,
    DiaChiIP          VARCHAR(45)  NULL,
    UserAgent         VARCHAR(255) NULL,
    NgayTao           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    HetHanLuc         TIMESTAMP    NOT NULL,
    ThuHoiLuc         TIMESTAMP    NULL,
    LyDoThuHoi        VARCHAR(100) NULL,

    CONSTRAINT CK_PDN_ThoiGian
        CHECK (HetHanLuc > NgayTao AND (ThuHoiLuc IS NULL OR ThuHoiLuc >= NgayTao))
);

CREATE INDEX IF NOT EXISTS idx_phien_taikhoan_active
    ON public.PHIEN_DANG_NHAP (MaTaiKhoan, HetHanLuc)
    WHERE ThuHoiLuc IS NULL;

-- 5. THIET_BI_KIOSK: Separately authorized branch-scoped Kiosk terminals
CREATE TABLE IF NOT EXISTS public.THIET_BI_KIOSK (
    MaThietBi         VARCHAR(20)  PRIMARY KEY,
    MaChiNhanh        VARCHAR(10)  NOT NULL
                      REFERENCES public.CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    TenThietBi        VARCHAR(100) NOT NULL,
    CuaKiemSoat       VARCHAR(50)  NOT NULL,
    DeviceSecretHash  VARCHAR(255) NOT NULL,
    TrangThai         VARCHAR(20)  NOT NULL DEFAULT 'Hoạt động',
    NgayTao           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    HoatDongCuoi      TIMESTAMP    NULL,

    CONSTRAINT CK_KIOSK_Ten
        CHECK (LENGTH(TRIM(TenThietBi)) >= 2),
    CONSTRAINT CK_KIOSK_Cua
        CHECK (LENGTH(TRIM(CuaKiemSoat)) > 0),
    CONSTRAINT CK_KIOSK_TrangThai
        CHECK (TrangThai IN ('Hoạt động', 'Vô hiệu hóa'))
);

CREATE INDEX IF NOT EXISTS idx_kiosk_chinhanh_trangthai
    ON public.THIET_BI_KIOSK (MaChiNhanh, TrangThai);

-- ============================================================================
-- Triggers: Normalize Email & Auto-revoke sessions when account is disabled
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_auth_normalize_taikhoan()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.Email := LOWER(TRIM(NEW.Email));
    NEW.NgayCapNhat := CURRENT_TIMESTAMP;

    IF TG_OP = 'UPDATE' AND OLD.TrangThai IS DISTINCT FROM NEW.TrangThai AND NEW.TrangThai = 'Tạm khóa' THEN
        UPDATE public.PHIEN_DANG_NHAP
        SET ThuHoiLuc = CURRENT_TIMESTAMP,
            LyDoThuHoi = COALESCE(LyDoThuHoi, 'ACCOUNT_DISABLED')
        WHERE MaTaiKhoan = NEW.MaTaiKhoan
          AND ThuHoiLuc IS NULL;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auth_normalize_taikhoan ON public.TAI_KHOAN;
CREATE TRIGGER trg_auth_normalize_taikhoan
    BEFORE INSERT OR UPDATE ON public.TAI_KHOAN
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_auth_normalize_taikhoan();

-- ============================================================================
-- Protected Auth Procedures (SECURITY DEFINER, fixed search_path)
-- ============================================================================

CREATE OR REPLACE PROCEDURE public.sp_auth_dang_ky_hoi_vien(
    IN  p_MaTaiKhoan   VARCHAR(25),
    IN  p_Email        VARCHAR(100),
    IN  p_PasswordHash VARCHAR(255),
    IN  p_MaToken      VARCHAR(36),
    IN  p_TokenHash    VARCHAR(255),
    IN  p_HetHanLuc    TIMESTAMP
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_email VARCHAR(100) := LOWER(TRIM(p_Email));
BEGIN
    IF p_PasswordHash IS NULL OR LENGTH(TRIM(p_PasswordHash)) = 0 THEN
        RAISE EXCEPTION 'PasswordHash is required for email registration' USING ERRCODE = '22023';
    END IF;

    -- Always force VaiTro = 'member' and TrangThai = 'Chờ xác thực' (prevents privilege escalation)
    INSERT INTO public.TAI_KHOAN (
        MaTaiKhoan, Email, PasswordHash, VaiTro,
        MaHoiVien, MaNhanVien, EmailDaXacThuc, TrangThai
    )
    VALUES (
        p_MaTaiKhoan, v_email, p_PasswordHash, 'member',
        NULL, NULL, FALSE, 'Chờ xác thực'
    );

    INSERT INTO public.TOKEN_XAC_THUC (
        MaToken, MaTaiKhoan, LoaiToken, TokenHash, HetHanLuc
    )
    VALUES (
        p_MaToken, p_MaTaiKhoan, 'EMAIL_VERIFY', p_TokenHash, p_HetHanLuc
    );
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_auth_xac_thuc_token(
    IN  p_TokenHash  VARCHAR(255),
    IN  p_LoaiToken  VARCHAR(30),
    OUT p_Success    BOOLEAN,
    OUT p_MaTaiKhoan VARCHAR(25),
    OUT p_Code       VARCHAR(40)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_token RECORD;
BEGIN
    p_Success := FALSE;
    p_MaTaiKhoan := NULL;
    p_Code := 'TOKEN_INVALID';

    SELECT MaToken, MaTaiKhoan, LoaiToken, HetHanLuc, DaSuDungLuc
    INTO v_token
    FROM public.TOKEN_XAC_THUC
    WHERE TokenHash = p_TokenHash
      AND LoaiToken = p_LoaiToken
    FOR UPDATE;

    IF NOT FOUND THEN
        p_Code := 'TOKEN_NOT_FOUND';
        RETURN;
    END IF;

    IF v_token.DaSuDungLuc IS NOT NULL THEN
        p_Code := 'TOKEN_ALREADY_USED';
        RETURN;
    END IF;

    IF v_token.HetHanLuc <= CURRENT_TIMESTAMP THEN
        p_Code := 'TOKEN_EXPIRED';
        RETURN;
    END IF;

    UPDATE public.TOKEN_XAC_THUC
    SET DaSuDungLuc = CURRENT_TIMESTAMP
    WHERE MaToken = v_token.MaToken;

    IF p_LoaiToken = 'EMAIL_VERIFY' THEN
        UPDATE public.TAI_KHOAN
        SET EmailDaXacThuc = TRUE,
            TrangThai = CASE WHEN TrangThai = 'Chờ xác thực' THEN 'Hoạt động' ELSE TrangThai END
        WHERE MaTaiKhoan = v_token.MaTaiKhoan
          AND TrangThai <> 'Tạm khóa';
    END IF;

    p_Success := TRUE;
    p_MaTaiKhoan := v_token.MaTaiKhoan;
    p_Code := 'OK';
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_auth_lien_ket_hoi_vien(
    IN p_MaTaiKhoan VARCHAR(25),
    IN p_MaHoiVien  VARCHAR(15)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tk RECORD;
BEGIN
    SELECT MaTaiKhoan, VaiTro, EmailDaXacThuc, TrangThai, MaHoiVien
    INTO v_tk
    FROM public.TAI_KHOAN
    WHERE MaTaiKhoan = p_MaTaiKhoan
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Account % not found', p_MaTaiKhoan USING ERRCODE = 'P0002';
    END IF;

    IF v_tk.VaiTro <> 'member' THEN
        RAISE EXCEPTION 'Only member accounts can link to HOI_VIEN' USING ERRCODE = '42501';
    END IF;

    IF NOT v_tk.EmailDaXacThuc OR v_tk.TrangThai <> 'Hoạt động' THEN
        RAISE EXCEPTION 'Verified active account is required before linking HOI_VIEN' USING ERRCODE = '42501';
    END IF;

    IF v_tk.MaHoiVien IS NOT NULL AND v_tk.MaHoiVien <> p_MaHoiVien THEN
        RAISE EXCEPTION 'Account % is already linked to another member', p_MaTaiKhoan USING ERRCODE = '23505';
    END IF;

    UPDATE public.TAI_KHOAN
    SET MaHoiVien = p_MaHoiVien
    WHERE MaTaiKhoan = p_MaTaiKhoan;
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_auth_xoay_refresh_token(
    IN  p_OldRefreshTokenHash VARCHAR(255),
    IN  p_MaPhienMoi          VARCHAR(36),
    IN  p_NewRefreshTokenHash VARCHAR(255),
    IN  p_HetHanLuc           TIMESTAMP,
    IN  p_DiaChiIP            VARCHAR(45),
    IN  p_UserAgent           VARCHAR(255),
    OUT p_Success             BOOLEAN,
    OUT p_MaTaiKhoan          VARCHAR(25),
    OUT p_Code                VARCHAR(40)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_old RECORD;
    v_tk_status VARCHAR(20);
BEGIN
    p_Success := FALSE;
    p_MaTaiKhoan := NULL;
    p_Code := 'SESSION_INVALID';

    SELECT MaPhien, MaTaiKhoan, HetHanLuc, ThuHoiLuc
    INTO v_old
    FROM public.PHIEN_DANG_NHAP
    WHERE RefreshTokenHash = p_OldRefreshTokenHash
    FOR UPDATE;

    IF NOT FOUND THEN
        p_Code := 'SESSION_NOT_FOUND';
        RETURN;
    END IF;

    IF v_old.ThuHoiLuc IS NOT NULL THEN
        -- Refresh token reuse detected: revoke all active sessions for this account
        UPDATE public.PHIEN_DANG_NHAP
        SET ThuHoiLuc = CURRENT_TIMESTAMP,
            LyDoThuHoi = 'TOKEN_REUSE_DETECTED'
        WHERE MaTaiKhoan = v_old.MaTaiKhoan
          AND ThuHoiLuc IS NULL;

        p_Code := 'SESSION_REVOKED';
        RETURN;
    END IF;

    IF v_old.HetHanLuc <= CURRENT_TIMESTAMP THEN
        p_Code := 'SESSION_EXPIRED';
        RETURN;
    END IF;

    SELECT TrangThai INTO v_tk_status
    FROM public.TAI_KHOAN
    WHERE MaTaiKhoan = v_old.MaTaiKhoan;

    IF v_tk_status IS DISTINCT FROM 'Hoạt động' THEN
        UPDATE public.PHIEN_DANG_NHAP
        SET ThuHoiLuc = CURRENT_TIMESTAMP,
            LyDoThuHoi = 'ACCOUNT_NOT_ACTIVE'
        WHERE MaPhien = v_old.MaPhien;

        p_Code := 'ACCOUNT_DISABLED';
        RETURN;
    END IF;

    UPDATE public.PHIEN_DANG_NHAP
    SET ThuHoiLuc = CURRENT_TIMESTAMP,
        LyDoThuHoi = 'ROTATED'
    WHERE MaPhien = v_old.MaPhien;

    INSERT INTO public.PHIEN_DANG_NHAP (
        MaPhien, MaTaiKhoan, RefreshTokenHash, DiaChiIP, UserAgent, HetHanLuc
    )
    VALUES (
        p_MaPhienMoi, v_old.MaTaiKhoan, p_NewRefreshTokenHash, p_DiaChiIP, p_UserAgent, p_HetHanLuc
    );

    p_Success := TRUE;
    p_MaTaiKhoan := v_old.MaTaiKhoan;
    p_Code := 'OK';
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_auth_thu_hoi_phien(
    IN p_MaPhien VARCHAR(36),
    IN p_LyDo    VARCHAR(100) DEFAULT 'LOGOUT'
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE public.PHIEN_DANG_NHAP
    SET ThuHoiLuc = CURRENT_TIMESTAMP,
        LyDoThuHoi = COALESCE(p_LyDo, 'LOGOUT')
    WHERE MaPhien = p_MaPhien
      AND ThuHoiLuc IS NULL;
END;
$$;

-- ============================================================================
-- Authentication Role & Least-Privilege Permissions (Phase A4)
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitnesslife_auth') THEN
        CREATE ROLE fitnesslife_auth NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;
END
$$;

REVOKE ALL ON TABLE
    public.TAI_KHOAN,
    public.OAUTH_LIEN_KET,
    public.TOKEN_XAC_THUC,
    public.PHIEN_DANG_NHAP,
    public.THIET_BI_KIOSK
FROM PUBLIC, fitnesslife_app;

REVOKE ALL ON FUNCTION public.fn_auth_normalize_taikhoan() FROM PUBLIC, fitnesslife_app;
REVOKE ALL ON PROCEDURE
    public.sp_auth_dang_ky_hoi_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIMESTAMP),
    public.sp_auth_xac_thuc_token(VARCHAR, VARCHAR),
    public.sp_auth_lien_ket_hoi_vien(VARCHAR, VARCHAR),
    public.sp_auth_xoay_refresh_token(VARCHAR, VARCHAR, VARCHAR, TIMESTAMP, VARCHAR, VARCHAR),
    public.sp_auth_thu_hoi_phien(VARCHAR, VARCHAR)
FROM PUBLIC, fitnesslife_app;

GRANT USAGE ON SCHEMA public TO fitnesslife_auth;

-- Grant minimal lookup columns on domain tables to fitnesslife_auth
GRANT SELECT (MaHoiVien, HoTen, Email, SDT, CCCD) ON public.HOI_VIEN TO fitnesslife_auth;
GRANT SELECT (MaNhanVien, MaChiNhanh, HoTen, Email, LoaiNhanVien) ON public.NHAN_VIEN TO fitnesslife_auth;
GRANT SELECT (MaChiNhanh, TenChiNhanh, TrangThai) ON public.CHI_NHANH TO fitnesslife_auth;

-- Auth runtime role manages auth tables & executes auth procedures
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.TAI_KHOAN,
    public.OAUTH_LIEN_KET,
    public.TOKEN_XAC_THUC,
    public.PHIEN_DANG_NHAP,
    public.THIET_BI_KIOSK
TO fitnesslife_auth;

GRANT EXECUTE ON PROCEDURE
    public.sp_auth_dang_ky_hoi_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIMESTAMP),
    public.sp_auth_xac_thuc_token(VARCHAR, VARCHAR),
    public.sp_auth_lien_ket_hoi_vien(VARCHAR, VARCHAR),
    public.sp_auth_xoay_refresh_token(VARCHAR, VARCHAR, VARCHAR, TIMESTAMP, VARCHAR, VARCHAR),
    public.sp_auth_thu_hoi_phien(VARCHAR, VARCHAR)
TO fitnesslife_auth;
