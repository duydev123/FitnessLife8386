-- ============================================================================
-- FitnessLife8386 — Step 11: HQ Catalog Safe-Delete & Reporting MV Refresh SPs
-- File: database/step11_hq_procedures.sql
-- Target: PostgreSQL 16 (Additive & idempotent least-privilege migration)
-- Security: Preserves SEC-01 & UIDEC-06 — fitnesslife_hq keeps SELECT-only on
--           all tables/MVs; mutations execute strictly via SECURITY DEFINER SPs.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- 1. Safe unreferenced Branch deletion (CHI_NHANH + child DICH_VU_CHI_NHANH)
CREATE OR REPLACE PROCEDURE public.sp_hq_xoa_chi_nhanh(
    IN p_MaChiNhanh VARCHAR(10)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_has_kiosk BOOLEAN := FALSE;
BEGIN
    PERFORM 1
    FROM public.CHI_NHANH
    WHERE MaChiNhanh = p_MaChiNhanh
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Chi nhánh % không tồn tại', p_MaChiNhanh USING ERRCODE = 'P0002';
    END IF;

    IF to_regclass('public.thiet_bi_kiosk') IS NOT NULL THEN
        EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.THIET_BI_KIOSK WHERE MaChiNhanh = $1)'
        INTO v_has_kiosk
        USING p_MaChiNhanh;
    END IF;

    IF v_has_kiosk
       OR EXISTS (SELECT 1 FROM public.NHAN_VIEN WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.LICH_SU_CONG_TAC WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.HOA_DON WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.TON_KHO WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (
           SELECT 1 FROM public.PHIEU_CHUYEN_KHO
           WHERE MaChiNhanhXuat = p_MaChiNhanh OR MaChiNhanhNhap = p_MaChiNhanh
       )
       OR EXISTS (SELECT 1 FROM public.LICH_LAM_VIEC_PT WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.LICH_HEN_PT WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.CHECK_IN WHERE MaChiNhanh = p_MaChiNhanh)
       OR EXISTS (SELECT 1 FROM public.CHECK_IN_ACTIVE WHERE MaChiNhanh = p_MaChiNhanh)
    THEN
        RAISE EXCEPTION 'Không thể xóa chi nhánh % vì bản ghi đang được tham chiếu bởi dữ liệu lịch sử hoặc vận hành',
            p_MaChiNhanh USING ERRCODE = '23503';
    END IF;

    DELETE FROM public.DICH_VU_CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh;
    DELETE FROM public.CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh;
END;
$$;

-- 2. Safe unreferenced Service Package deletion (GOI_DICH_VU + child DICH_VU_CHI_NHANH)
CREATE OR REPLACE PROCEDURE public.sp_hq_xoa_goi_dich_vu(
    IN p_MaGoi VARCHAR(15)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM 1
    FROM public.GOI_DICH_VU
    WHERE MaGoi = p_MaGoi
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Gói dịch vụ % không tồn tại', p_MaGoi USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.CHI_TIET_DICH_VU WHERE MaGoi = p_MaGoi)
       OR EXISTS (SELECT 1 FROM public.DANG_KY_GOI WHERE MaGoi = p_MaGoi)
    THEN
        RAISE EXCEPTION 'Không thể xóa gói dịch vụ % vì bản ghi đang được tham chiếu bởi hóa đơn hoặc đăng ký gói',
            p_MaGoi USING ERRCODE = '23503';
    END IF;

    DELETE FROM public.DICH_VU_CHI_NHANH WHERE MaGoi = p_MaGoi;
    DELETE FROM public.GOI_DICH_VU WHERE MaGoi = p_MaGoi;
END;
$$;

-- 3. Safe unreferenced Retail Product deletion (SAN_PHAM)
CREATE OR REPLACE PROCEDURE public.sp_hq_xoa_san_pham(
    IN p_MaSanPham VARCHAR(15)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM 1
    FROM public.SAN_PHAM
    WHERE MaSanPham = p_MaSanPham
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Sản phẩm % không tồn tại', p_MaSanPham USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.CHI_TIET_SAN_PHAM WHERE MaSanPham = p_MaSanPham)
       OR EXISTS (SELECT 1 FROM public.TON_KHO WHERE MaSanPham = p_MaSanPham)
       OR EXISTS (SELECT 1 FROM public.CHI_TIET_PHIEU_CHUYEN_KHO WHERE MaSanPham = p_MaSanPham)
    THEN
        RAISE EXCEPTION 'Không thể xóa sản phẩm % vì bản ghi đang được tham chiếu bởi hóa đơn, tồn kho hoặc phiếu chuyển kho',
            p_MaSanPham USING ERRCODE = '23503';
    END IF;

    DELETE FROM public.SAN_PHAM WHERE MaSanPham = p_MaSanPham;
END;
$$;

-- 4. Controlled Reporting Materialized View Refresh (owner context via SECURITY DEFINER)
CREATE OR REPLACE PROCEDURE public.sp_hq_lam_moi_bao_cao_mv()
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF to_regclass('public.mv_doanh_thu_thang_chinhanh') IS NOT NULL THEN
        REFRESH MATERIALIZED VIEW public.mv_doanh_thu_thang_chinhanh;
        ANALYZE public.mv_doanh_thu_thang_chinhanh;
    END IF;

    IF to_regclass('public.mv_thong_ke_checkin_thang') IS NOT NULL THEN
        REFRESH MATERIALIZED VIEW public.mv_thong_ke_checkin_thang;
        ANALYZE public.mv_thong_ke_checkin_thang;
    END IF;
END;
$$;

-- 5. Least-Privilege ACL Hardening (only fitnesslife_hq & owner may execute)
REVOKE ALL ON PROCEDURE
    public.sp_hq_xoa_chi_nhanh(VARCHAR),
    public.sp_hq_xoa_goi_dich_vu(VARCHAR),
    public.sp_hq_xoa_san_pham(VARCHAR),
    public.sp_hq_lam_moi_bao_cao_mv()
FROM PUBLIC, fitnesslife_app, fitnesslife_auth;

GRANT EXECUTE ON PROCEDURE
    public.sp_hq_xoa_chi_nhanh(VARCHAR),
    public.sp_hq_xoa_goi_dich_vu(VARCHAR),
    public.sp_hq_xoa_san_pham(VARCHAR),
    public.sp_hq_lam_moi_bao_cao_mv()
TO fitnesslife_hq;

COMMIT;
