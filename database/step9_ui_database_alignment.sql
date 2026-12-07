-- ============================================================================
-- FitnessLife8386 — Phase 2.4 (Phase B): UI–Database Alignment & HQ Roles
-- File: database/step9_ui_database_alignment.sql
-- Target: PostgreSQL 16 (Additive migration, idempotent)
-- Decisions: UIDEC-03 (DICH_VU_CHI_NHANH), UIDEC-06 (fitnesslife_hq + SPs)
-- Preserved: UIDEC-01 (Tiền mặt, VNPay, Thẻ), UIDEC-02, UIDEC-04, UIDEC-05, UIDEC-07, UIDEC-08
-- ============================================================================

-- 1. UIDEC-03: Branch-Service Availability Association Table
CREATE TABLE IF NOT EXISTS public.DICH_VU_CHI_NHANH (
    MaChiNhanh   VARCHAR(10) NOT NULL
                 REFERENCES public.CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaGoi        VARCHAR(15) NOT NULL
                 REFERENCES public.GOI_DICH_VU(MaGoi) ON UPDATE CASCADE ON DELETE RESTRICT,
    TrangThai    VARCHAR(20) NOT NULL DEFAULT 'Đang hoạt động',
    NgayCapNhat  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT PK_DICH_VU_CHI_NHANH PRIMARY KEY (MaChiNhanh, MaGoi),
    CONSTRAINT CK_DVCN_TrangThai CHECK (TrangThai IN ('Đang hoạt động', 'Tạm ngừng'))
);

CREATE INDEX IF NOT EXISTS idx_dvcn_goi_trangthai
    ON public.DICH_VU_CHI_NHANH (MaGoi, TrangThai);

-- Safe additive backfill for existing branches and service packages (never overwrites existing rows)
INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai)
SELECT cn.MaChiNhanh, g.MaGoi, 'Đang hoạt động'
FROM public.CHI_NHANH cn
CROSS JOIN public.GOI_DICH_VU g
ON CONFLICT (MaChiNhanh, MaGoi) DO NOTHING;

-- Authorized branch-scoped update procedure (does NOT revoke existing paid DANG_KY_GOI)
CREATE OR REPLACE PROCEDURE public.sp_cap_nhat_trang_thai_dich_vu_chi_nhanh(
    IN p_MaChiNhanh VARCHAR(10),
    IN p_MaGoi      VARCHAR(15),
    IN p_TrangThai  VARCHAR(20)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_TrangThai NOT IN ('Đang hoạt động', 'Tạm ngừng') THEN
        RAISE EXCEPTION 'Trạng thái dịch vụ chi nhánh không hợp lệ: %', p_TrangThai USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh) THEN
        RAISE EXCEPTION 'Chi nhánh % không tồn tại', p_MaChiNhanh USING ERRCODE = '23503';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.GOI_DICH_VU WHERE MaGoi = p_MaGoi) THEN
        RAISE EXCEPTION 'Gói dịch vụ % không tồn tại', p_MaGoi USING ERRCODE = '23503';
    END IF;

    INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai, NgayCapNhat)
    VALUES (p_MaChiNhanh, p_MaGoi, p_TrangThai, CURRENT_TIMESTAMP)
    ON CONFLICT (MaChiNhanh, MaGoi)
    DO UPDATE SET
        TrangThai   = EXCLUDED.TrangThai,
        NgayCapNhat = CURRENT_TIMESTAMP;
END;
$$;

-- ============================================================================
-- 2. UIDEC-06: Dedicated Restricted HQ Role & Protected Business Procedures
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitnesslife_hq') THEN
        CREATE ROLE fitnesslife_hq NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;
END
$$;

-- 2.1 Branch Management (CHI_NHANH)
CREATE OR REPLACE PROCEDURE public.sp_hq_tao_chi_nhanh(
    IN p_MaChiNhanh  VARCHAR(10),
    IN p_TenChiNhanh VARCHAR(100),
    IN p_TrangThai   VARCHAR(30),
    IN p_DiaChi      VARCHAR(255),
    IN p_SoDienThoai VARCHAR(11),
    IN p_GioMoCua    TIME,
    IN p_GioDongCua  TIME,
    IN p_SucChua     INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.CHI_NHANH (
        MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua
    )
    VALUES (
        p_MaChiNhanh, TRIM(p_TenChiNhanh), COALESCE(p_TrangThai, 'Đang hoạt động'),
        TRIM(p_DiaChi), p_SoDienThoai, p_GioMoCua, p_GioDongCua, p_SucChua
    );

    -- Initialize branch-service associations for all existing packages
    INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai)
    SELECT p_MaChiNhanh, g.MaGoi, 'Đang hoạt động'
    FROM public.GOI_DICH_VU g
    ON CONFLICT (MaChiNhanh, MaGoi) DO NOTHING;
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_hq_cap_nhat_chi_nhanh(
    IN p_MaChiNhanh  VARCHAR(10),
    IN p_TenChiNhanh VARCHAR(100),
    IN p_TrangThai   VARCHAR(30),
    IN p_DiaChi      VARCHAR(255),
    IN p_SoDienThoai VARCHAR(11),
    IN p_GioMoCua    TIME,
    IN p_GioDongCua  TIME,
    IN p_SucChua     INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE public.CHI_NHANH
    SET TenChiNhanh = TRIM(p_TenChiNhanh),
        TrangThai   = p_TrangThai,
        DiaChi      = TRIM(p_DiaChi),
        SoDienThoai = p_SoDienThoai,
        GioMoCua    = p_GioMoCua,
        GioDongCua  = p_GioDongCua,
        SucChua     = p_SucChua
    WHERE MaChiNhanh = p_MaChiNhanh;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Chi nhánh % không tồn tại', p_MaChiNhanh USING ERRCODE = 'P0002';
    END IF;
END;
$$;

-- 2.2 Service Package Catalog (GOI_DICH_VU)
CREATE OR REPLACE PROCEDURE public.sp_hq_tao_goi_dich_vu(
    IN p_MaGoi           VARCHAR(15),
    IN p_TenGoi          VARCHAR(100),
    IN p_PhanLoaiDichVu  VARCHAR(20),
    IN p_ThoiHanSuDung   INTEGER,
    IN p_DonGiaNiemYet   NUMERIC(15,2),
    IN p_SoBuoiPT        INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.GOI_DICH_VU (
        MaGoi, TenGoi, PhanLoaiDichVu, ThoiHanSuDung, DonGiaNiemYet, SoBuoiPT
    )
    VALUES (
        p_MaGoi, TRIM(p_TenGoi), p_PhanLoaiDichVu, p_ThoiHanSuDung, p_DonGiaNiemYet, p_SoBuoiPT
    );

    INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai)
    SELECT cn.MaChiNhanh, p_MaGoi, 'Đang hoạt động'
    FROM public.CHI_NHANH cn
    ON CONFLICT (MaChiNhanh, MaGoi) DO NOTHING;
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_hq_cap_nhat_goi_dich_vu(
    IN p_MaGoi         VARCHAR(15),
    IN p_TenGoi        VARCHAR(100),
    IN p_ThoiHanSuDung INTEGER,
    IN p_DonGiaNiemYet NUMERIC(15,2),
    IN p_SoBuoiPT      INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- PhanLoaiDichVu is intentionally immutable after creation to protect active DANG_KY_GOI & LICH_HEN_PT
    UPDATE public.GOI_DICH_VU
    SET TenGoi        = TRIM(p_TenGoi),
        ThoiHanSuDung = p_ThoiHanSuDung,
        DonGiaNiemYet = p_DonGiaNiemYet,
        SoBuoiPT      = p_SoBuoiPT
    WHERE MaGoi = p_MaGoi;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Gói dịch vụ % không tồn tại', p_MaGoi USING ERRCODE = 'P0002';
    END IF;
END;
$$;

-- 2.3 Product Catalog (SAN_PHAM)
CREATE OR REPLACE PROCEDURE public.sp_hq_tao_san_pham(
    IN p_MaSanPham     VARCHAR(15),
    IN p_TenSanPham    VARCHAR(150),
    IN p_DonGiaNiemYet NUMERIC(15,2),
    IN p_LoaiSanPham   VARCHAR(30)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.SAN_PHAM (MaSanPham, TenSanPham, DonGiaNiemYet, LoaiSanPham)
    VALUES (p_MaSanPham, TRIM(p_TenSanPham), p_DonGiaNiemYet, p_LoaiSanPham);
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_hq_cap_nhat_san_pham(
    IN p_MaSanPham     VARCHAR(15),
    IN p_TenSanPham    VARCHAR(150),
    IN p_DonGiaNiemYet NUMERIC(15,2),
    IN p_LoaiSanPham   VARCHAR(30)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE public.SAN_PHAM
    SET TenSanPham    = TRIM(p_TenSanPham),
        DonGiaNiemYet = p_DonGiaNiemYet,
        LoaiSanPham   = p_LoaiSanPham
    WHERE MaSanPham = p_MaSanPham;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Sản phẩm % không tồn tại', p_MaSanPham USING ERRCODE = 'P0002';
    END IF;
END;
$$;

-- 2.4 Membership Tiers (HANG_HOI_VIEN - UIDEC-04: no loyalty multiplier changes)
CREATE OR REPLACE PROCEDURE public.sp_hq_cap_nhat_hang_hoi_vien(
    IN p_MaHang          VARCHAR(10),
    IN p_DieuKienChiTieu NUMERIC(15,2),
    IN p_TyLeChietKhau   NUMERIC(4,3)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE public.HANG_HOI_VIEN
    SET DieuKienChiTieu = p_DieuKienChiTieu,
        TyLeChietKhau   = p_TyLeChietKhau
    WHERE MaHang = p_MaHang;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Hạng hội viên % không tồn tại', p_MaHang USING ERRCODE = 'P0002';
    END IF;
END;
$$;

-- 2.5 HR Provisioning & Atomic Branch Transfer (NHAN_VIEN + LICH_SU_CONG_TAC)
CREATE OR REPLACE PROCEDURE public.sp_hq_tao_nhan_vien(
    IN p_MaNhanVien   VARCHAR(15),
    IN p_MaChiNhanh   VARCHAR(10),
    IN p_HoTen        VARCHAR(100),
    IN p_SDT          VARCHAR(11),
    IN p_Email        VARCHAR(100),
    IN p_CCCD         CHAR(12),
    IN p_GioiTinh     VARCHAR(5),
    IN p_NgaySinh     DATE,
    IN p_DiaChi       VARCHAR(255),
    IN p_LoaiNhanVien VARCHAR(30),
    IN p_MucLuongCoBan NUMERIC(15,2),
    IN p_MaLichSu     VARCHAR(20),
    IN p_NgayBatDau   TIMESTAMP
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.NHAN_VIEN (
        MaNhanVien, MaChiNhanh, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, DiaChi, LoaiNhanVien, MucLuongCoBan
    )
    VALUES (
        p_MaNhanVien, p_MaChiNhanh, TRIM(p_HoTen), p_SDT, p_Email, p_CCCD,
        p_GioiTinh, p_NgaySinh, p_DiaChi, p_LoaiNhanVien, p_MucLuongCoBan
    );

    INSERT INTO public.LICH_SU_CONG_TAC (
        MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh
    )
    VALUES (
        p_MaLichSu, p_MaNhanVien, p_MaChiNhanh, COALESCE(p_NgayBatDau, CURRENT_TIMESTAMP), NULL, p_LoaiNhanVien
    );
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_hq_cap_nhat_nhan_vien(
    IN p_MaNhanVien    VARCHAR(15),
    IN p_HoTen         VARCHAR(100),
    IN p_SDT           VARCHAR(11),
    IN p_Email         VARCHAR(100),
    IN p_GioiTinh      VARCHAR(5),
    IN p_NgaySinh      DATE,
    IN p_DiaChi        VARCHAR(255),
    IN p_MucLuongCoBan NUMERIC(15,2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- MaChiNhanh and LoaiNhanVien must only change via sp_hq_dieu_chuyen_nhan_vien to preserve LICH_SU_CONG_TAC
    UPDATE public.NHAN_VIEN
    SET HoTen         = TRIM(p_HoTen),
        SDT           = p_SDT,
        Email         = p_Email,
        GioiTinh      = p_GioiTinh,
        NgaySinh      = p_NgaySinh,
        DiaChi        = p_DiaChi,
        MucLuongCoBan = p_MucLuongCoBan
    WHERE MaNhanVien = p_MaNhanVien;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Nhân viên % không tồn tại', p_MaNhanVien USING ERRCODE = 'P0002';
    END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE public.sp_hq_dieu_chuyen_nhan_vien(
    IN p_MaNhanVien     VARCHAR(15),
    IN p_MaChiNhanhMoi  VARCHAR(10),
    IN p_ChucVuMoi      VARCHAR(30),
    IN p_NgayDieuChuyen TIMESTAMP,
    IN p_MaLichSuMoi    VARCHAR(20)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_nv           RECORD;
    v_ls_hien_tai  RECORD;
    v_cn_trangthai VARCHAR(30);
    v_ts           TIMESTAMP := COALESCE(p_NgayDieuChuyen, CURRENT_TIMESTAMP);
BEGIN
    SELECT MaNhanVien, MaChiNhanh, LoaiNhanVien
    INTO v_nv
    FROM public.NHAN_VIEN
    WHERE MaNhanVien = p_MaNhanVien
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Nhân viên % không tồn tại', p_MaNhanVien USING ERRCODE = 'P0002';
    END IF;

    SELECT TrangThai INTO v_cn_trangthai
    FROM public.CHI_NHANH
    WHERE MaChiNhanh = p_MaChiNhanhMoi;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Chi nhánh đích % không tồn tại', p_MaChiNhanhMoi USING ERRCODE = '23503';
    END IF;

    IF v_cn_trangthai <> 'Đang hoạt động' THEN
        RAISE EXCEPTION 'Không thể điều chuyển đến chi nhánh đang ở trạng thái %', v_cn_trangthai USING ERRCODE = '22023';
    END IF;

    IF v_nv.MaChiNhanh = p_MaChiNhanhMoi AND v_nv.LoaiNhanVien = p_ChucVuMoi THEN
        RAISE EXCEPTION 'Nhân viên % đã thuộc chi nhánh % với chức vụ %', p_MaNhanVien, p_MaChiNhanhMoi, p_ChucVuMoi USING ERRCODE = '22023';
    END IF;

    SELECT MaLichSu, NgayBatDau
    INTO v_ls_hien_tai
    FROM public.LICH_SU_CONG_TAC
    WHERE MaNhanVien = p_MaNhanVien
      AND NgayKetThuc IS NULL
    ORDER BY NgayBatDau DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
        IF v_ts <= v_ls_hien_tai.NgayBatDau + INTERVAL '1 second' THEN
            RAISE EXCEPTION 'Ngày điều chuyển (%) phải sau ngày bắt đầu công tác hiện tại (%)', v_ts, v_ls_hien_tai.NgayBatDau USING ERRCODE = '22023';
        END IF;

        UPDATE public.LICH_SU_CONG_TAC
        SET NgayKetThuc = v_ts - INTERVAL '1 second'
        WHERE MaLichSu = v_ls_hien_tai.MaLichSu;
    END IF;

    INSERT INTO public.LICH_SU_CONG_TAC (
        MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh
    )
    VALUES (
        p_MaLichSuMoi, p_MaNhanVien, p_MaChiNhanhMoi, v_ts, NULL, p_ChucVuMoi
    );

    UPDATE public.NHAN_VIEN
    SET MaChiNhanh   = p_MaChiNhanhMoi,
        LoaiNhanVien = p_ChucVuMoi
    WHERE MaNhanVien = p_MaNhanVien;
END;
$$;

-- ============================================================================
-- 3. Permission Hardening (Revoke PUBLIC, isolate fitnesslife_hq vs app/auth)
-- ============================================================================

REVOKE ALL ON TABLE public.DICH_VU_CHI_NHANH FROM PUBLIC, fitnesslife_app, fitnesslife_auth;
REVOKE ALL ON PROCEDURE public.sp_cap_nhat_trang_thai_dich_vu_chi_nhanh(VARCHAR, VARCHAR, VARCHAR)
    FROM PUBLIC, fitnesslife_app, fitnesslife_auth;

REVOKE ALL ON PROCEDURE
    public.sp_hq_tao_chi_nhanh(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIME, TIME, INTEGER),
    public.sp_hq_cap_nhat_chi_nhanh(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIME, TIME, INTEGER),
    public.sp_hq_tao_goi_dich_vu(VARCHAR, VARCHAR, VARCHAR, INTEGER, NUMERIC, INTEGER),
    public.sp_hq_cap_nhat_goi_dich_vu(VARCHAR, VARCHAR, INTEGER, NUMERIC, INTEGER),
    public.sp_hq_tao_san_pham(VARCHAR, VARCHAR, NUMERIC, VARCHAR),
    public.sp_hq_cap_nhat_san_pham(VARCHAR, VARCHAR, NUMERIC, VARCHAR),
    public.sp_hq_cap_nhat_hang_hoi_vien(VARCHAR, NUMERIC, NUMERIC),
    public.sp_hq_tao_nhan_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, CHAR, VARCHAR, DATE, VARCHAR, VARCHAR, NUMERIC, VARCHAR, TIMESTAMP),
    public.sp_hq_cap_nhat_nhan_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, DATE, VARCHAR, NUMERIC),
    public.sp_hq_dieu_chuyen_nhan_vien(VARCHAR, VARCHAR, VARCHAR, TIMESTAMP, VARCHAR)
FROM PUBLIC, fitnesslife_app, fitnesslife_auth;

-- fitnesslife_app gets read access + branch service status update SP only
GRANT SELECT ON public.DICH_VU_CHI_NHANH TO fitnesslife_app;
GRANT EXECUTE ON PROCEDURE public.sp_cap_nhat_trang_thai_dich_vu_chi_nhanh(VARCHAR, VARCHAR, VARCHAR) TO fitnesslife_app;

-- fitnesslife_hq gets read access on business & reporting tables (NO auth tables!)
GRANT USAGE ON SCHEMA public TO fitnesslife_hq;
GRANT SELECT ON
    public.HANG_HOI_VIEN,
    public.HOI_VIEN,
    public.CHI_NHANH,
    public.NHAN_VIEN,
    public.LICH_SU_CONG_TAC,
    public.GOI_DICH_VU,
    public.SAN_PHAM,
    public.TON_KHO,
    public.PHIEU_CHUYEN_KHO,
    public.CHI_TIET_PHIEU_CHUYEN_KHO,
    public.HOA_DON,
    public.CHI_TIET_SAN_PHAM,
    public.CHI_TIET_DICH_VU,
    public.DANG_KY_GOI,
    public.LICH_LAM_VIEC_PT,
    public.LICH_HEN_PT,
    public.CHECK_IN,
    public.CHECK_IN_ACTIVE,
    public.DICH_VU_CHI_NHANH
TO fitnesslife_hq;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_matviews WHERE schemaname = 'public' AND matviewname = 'mv_thong_ke_checkin_thang') THEN
        EXECUTE 'GRANT SELECT ON public.mv_thong_ke_checkin_thang TO fitnesslife_hq';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_matviews WHERE schemaname = 'public' AND matviewname = 'mv_doanh_thu_thang_chinhanh') THEN
        EXECUTE 'GRANT SELECT ON public.mv_doanh_thu_thang_chinhanh TO fitnesslife_hq';
    END IF;
END
$$;

GRANT EXECUTE ON FUNCTION public.fn_tinh_hoa_hong_pt_thang(INT, INT, NUMERIC) TO fitnesslife_hq;
GRANT EXECUTE ON PROCEDURE
    public.sp_hq_tao_chi_nhanh(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIME, TIME, INTEGER),
    public.sp_hq_cap_nhat_chi_nhanh(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIME, TIME, INTEGER),
    public.sp_hq_tao_goi_dich_vu(VARCHAR, VARCHAR, VARCHAR, INTEGER, NUMERIC, INTEGER),
    public.sp_hq_cap_nhat_goi_dich_vu(VARCHAR, VARCHAR, INTEGER, NUMERIC, INTEGER),
    public.sp_hq_tao_san_pham(VARCHAR, VARCHAR, NUMERIC, VARCHAR),
    public.sp_hq_cap_nhat_san_pham(VARCHAR, VARCHAR, NUMERIC, VARCHAR),
    public.sp_hq_cap_nhat_hang_hoi_vien(VARCHAR, NUMERIC, NUMERIC),
    public.sp_hq_tao_nhan_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, CHAR, VARCHAR, DATE, VARCHAR, VARCHAR, NUMERIC, VARCHAR, TIMESTAMP),
    public.sp_hq_cap_nhat_nhan_vien(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, DATE, VARCHAR, NUMERIC),
    public.sp_hq_dieu_chuyen_nhan_vien(VARCHAR, VARCHAR, VARCHAR, TIMESTAMP, VARCHAR)
TO fitnesslife_hq;
