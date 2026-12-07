-- ============================================================================
-- STEP 7C: LEAST-PRIVILEGE ROLE & PERMISSION HARDENING (SEC-01)
-- File: database/step7_security_hardening.sql
-- Notes: Creates NOLOGIN roles (no hardcoded passwords). Assign login users
--        in deployment environments via `GRANT fitnesslife_app TO <app_user>`.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- 1. Create separation-of-duty NOLOGIN roles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitnesslife_migrator') THEN
        CREATE ROLE fitnesslife_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitnesslife_app') THEN
        CREATE ROLE fitnesslife_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
END $$;

-- 2. Prevent untrusted object creation in public schema & revoke PUBLIC privileges
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL PROCEDURES IN SCHEMA public FROM PUBLIC;

-- 3. Grant schema usage
GRANT USAGE ON SCHEMA public TO fitnesslife_app, fitnesslife_migrator;

-- 4. Read access for runtime application role across domain tables & materialized views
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
    public.CHECK_IN_ACTIVE
TO fitnesslife_app;

DO $$
BEGIN
    IF to_regclass('public.mv_thong_ke_checkin_thang') IS NOT NULL THEN
        GRANT SELECT ON public.mv_thong_ke_checkin_thang TO fitnesslife_app;
    END IF;
    IF to_regclass('public.mv_doanh_thu_thang_chinhanh') IS NOT NULL THEN
        GRANT SELECT ON public.mv_doanh_thu_thang_chinhanh TO fitnesslife_app;
    END IF;
END $$;

-- 5. Least-privilege DML for fitnesslife_app
-- Protected tables (TON_KHO, CHECK_IN, CHECK_IN_ACTIVE, PHIEU_CHUYEN_KHO) remain SELECT-only;
-- mutations must go through official SECURITY DEFINER procedures.
GRANT INSERT (MaHoiVien, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy),
      UPDATE (HoTen, SDT, Email, GioiTinh, NgaySinh)
ON public.HOI_VIEN TO fitnesslife_app;

GRANT INSERT (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, GiamGia, KenhLap, HinhThucThanhToan),
      UPDATE (GiamGia, HinhThucThanhToan)
ON public.HOA_DON TO fitnesslife_app;

GRANT INSERT, UPDATE, DELETE ON
    public.CHI_TIET_SAN_PHAM,
    public.CHI_TIET_DICH_VU,
    public.DANG_KY_GOI,
    public.CHI_TIET_PHIEU_CHUYEN_KHO,
    public.LICH_LAM_VIEC_PT,
    public.LICH_HEN_PT
TO fitnesslife_app;

-- 6. Grant EXECUTE on official runtime procedures & read/calc functions to fitnesslife_app
GRANT EXECUTE ON PROCEDURE
    public.sp_checkin(VARCHAR, VARCHAR, VARCHAR, VARCHAR, TIMESTAMP),
    public.sp_checkout(VARCHAR, TIMESTAMP),
    public.sp_thanh_toan_hoa_don(VARCHAR, VARCHAR),
    public.sp_huy_hoa_don(VARCHAR, VARCHAR, BOOLEAN),
    public.sp_tao_phieu_chuyen_kho(VARCHAR, VARCHAR, VARCHAR, VARCHAR),
    public.sp_xuat_phieu_chuyen_kho(VARCHAR),
    public.sp_nhan_phieu_chuyen_kho(VARCHAR),
    public.sp_huy_phieu_chuyen_kho(VARCHAR, BOOLEAN),
    public.sp_dat_lich_hen_pt(VARCHAR, VARCHAR, VARCHAR, VARCHAR, DATE, TIME, TIME)
TO fitnesslife_app;

GRANT EXECUTE ON FUNCTION
    public.fn_xet_hang_hoivien(NUMERIC),
    public.fn_tinh_giamgia_theo_hang(VARCHAR, NUMERIC),
    public.fn_tinh_hoa_hong_pt_thang(INT, INT, NUMERIC)
TO fitnesslife_app;

-- 7. Ensure internal trigger helper that syncs HOA_DON.TongTien runs cleanly under least privilege
ALTER FUNCTION public.fn_capnhat_tongtien_hoadon()
    SECURITY DEFINER
    SET search_path = public, pg_temp;

COMMIT;
