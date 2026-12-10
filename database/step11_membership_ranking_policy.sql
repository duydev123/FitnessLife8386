-- ============================================================================
-- STEP 11: CONFIRMED MEMBERSHIP RANKING POLICY (UNRANKED DEFAULT + NEW TIERS)
-- File: database/step11_membership_ranking_policy.sql
-- Target: PostgreSQL 16 (Additive & idempotent migration)
-- Policy:
--   - UNRANKED (MaHang = NULL): 0 VND -> 0%
--   - SILVER:   >= 5,000,000 VND -> 5% (0.050)
--   - GOLD:     >= 15,000,000 VND -> 10% (0.100)
--   - PLATINUM: >= 30,000,000 VND -> 15% (0.150)
-- Safety: Does NOT bulk-downgrade existing HOI_VIEN rows or alter historical HOA_DON.
-- ============================================================================

BEGIN;

-- 1. Allow NULL (UNRANKED) on HOI_VIEN.MaHang and set DEFAULT NULL for new members
ALTER TABLE public.HOI_VIEN
    ALTER COLUMN MaHang DROP NOT NULL;

ALTER TABLE public.HOI_VIEN
    ALTER COLUMN MaHang SET DEFAULT NULL;

-- 2. Sync official tier thresholds & discount rates in HANG_HOI_VIEN
-- (HANG_HOI_VIEN only contains SILVER, GOLD, PLATINUM; UNRANKED is MaHang IS NULL)
INSERT INTO public.HANG_HOI_VIEN (MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau)
VALUES
    ('SILVER',   'Silver',   5000000.00,  0.050),
    ('GOLD',     'Gold',     15000000.00, 0.100),
    ('PLATINUM', 'Platinum', 30000000.00, 0.150)
ON CONFLICT (MaHang) DO UPDATE
SET TenHang         = EXCLUDED.TenHang,
    DieuKienChiTieu = EXCLUDED.DieuKienChiTieu,
    TyLeChietKhau   = EXCLUDED.TyLeChietKhau;

-- 3. Update fn_xet_hang_hoivien: NO fallback to SILVER when below lowest threshold
CREATE OR REPLACE FUNCTION public.fn_xet_hang_hoivien(p_tong_chi_tieu NUMERIC)
RETURNS VARCHAR(10) AS $$
DECLARE
    v_ma_hang VARCHAR(10);
BEGIN
    SELECT MaHang
    INTO v_ma_hang
    FROM public.HANG_HOI_VIEN
    WHERE DieuKienChiTieu <= COALESCE(p_tong_chi_tieu, 0)
    ORDER BY DieuKienChiTieu DESC
    LIMIT 1;

    -- Returns NULL (UNRANKED) when spending is below the lowest tier threshold
    RETURN v_ma_hang;
END;
$$ LANGUAGE plpgsql;

-- 4. Update fn_tinh_giamgia_theo_hang: explicit LEFT JOIN so UNRANKED returns 0
CREATE OR REPLACE FUNCTION public.fn_tinh_giamgia_theo_hang(
    p_ma_hoi_vien VARCHAR,
    p_tong_tien   NUMERIC
)
RETURNS NUMERIC AS $$
DECLARE
    v_ty_le NUMERIC(4, 3);
BEGIN
    IF p_ma_hoi_vien IS NULL OR p_tong_tien IS NULL OR p_tong_tien <= 0 THEN
        RETURN 0;
    END IF;

    SELECT COALESCE(hh.TyLeChietKhau, 0)
    INTO v_ty_le
    FROM public.HOI_VIEN hv
    LEFT JOIN public.HANG_HOI_VIEN hh ON hv.MaHang = hh.MaHang
    WHERE hv.MaHoiVien = p_ma_hoi_vien;

    IF NOT FOUND OR v_ty_le IS NULL OR v_ty_le <= 0 THEN
        RETURN 0;
    END IF;

    RETURN ROUND(p_tong_tien * v_ty_le, 0);
END;
$$ LANGUAGE plpgsql;

COMMIT;

