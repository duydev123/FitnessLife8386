-- ============================================================================
-- FitnessLife8386 — Development Seed Integrity Verification
-- ============================================================================

DO $$
DECLARE
    v_cnt BIGINT;
BEGIN
    -- 1. Minimum record count assertions
    SELECT COUNT(*) INTO v_cnt FROM public.CHI_NHANH;
    IF v_cnt < 12 THEN RAISE EXCEPTION 'Expected >= 12 CHI_NHANH, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.HANG_HOI_VIEN;
    IF v_cnt < 3 THEN RAISE EXCEPTION 'Expected >= 3 HANG_HOI_VIEN, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.HOI_VIEN;
    IF v_cnt < 200 THEN RAISE EXCEPTION 'Expected >= 200 HOI_VIEN, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.NHAN_VIEN;
    IF v_cnt < 60 THEN RAISE EXCEPTION 'Expected >= 60 NHAN_VIEN, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.GOI_DICH_VU;
    IF v_cnt < 16 THEN RAISE EXCEPTION 'Expected >= 16 GOI_DICH_VU, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.SAN_PHAM;
    IF v_cnt < 30 THEN RAISE EXCEPTION 'Expected >= 30 SAN_PHAM, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.HOA_DON;
    IF v_cnt < 500 THEN RAISE EXCEPTION 'Expected >= 500 HOA_DON, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.DANG_KY_GOI;
    IF v_cnt < 250 THEN RAISE EXCEPTION 'Expected >= 250 DANG_KY_GOI, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.LICH_LAM_VIEC_PT;
    IF v_cnt < 300 THEN RAISE EXCEPTION 'Expected >= 300 LICH_LAM_VIEC_PT, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.LICH_HEN_PT;
    IF v_cnt < 200 THEN RAISE EXCEPTION 'Expected >= 200 LICH_HEN_PT, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.CHECK_IN;
    IF v_cnt < 5000 THEN RAISE EXCEPTION 'Expected >= 5000 CHECK_IN, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.PHIEU_CHUYEN_KHO;
    IF v_cnt < 30 THEN RAISE EXCEPTION 'Expected >= 30 PHIEU_CHUYEN_KHO, got %', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.THIET_BI_KIOSK;
    IF v_cnt < 12 THEN RAISE EXCEPTION 'Expected >= 12 THIET_BI_KIOSK, got %', v_cnt; END IF;

    -- 2. Negative stock check
    SELECT COUNT(*) INTO v_cnt FROM public.TON_KHO WHERE SoLuongTon < 0;
    IF v_cnt > 0 THEN RAISE EXCEPTION 'Negative stock detected: % rows', v_cnt; END IF;

    -- 3. Invoice totals vs line items
    SELECT COUNT(*) INTO v_cnt
    FROM public.HOA_DON hd
    WHERE hd.TongTien <> (
        COALESCE((SELECT SUM(ThanhTien) FROM public.CHI_TIET_SAN_PHAM WHERE MaHoaDon = hd.MaHoaDon), 0) +
        COALESCE((SELECT SUM(ThanhTien) FROM public.CHI_TIET_DICH_VU WHERE MaHoaDon = hd.MaHoaDon), 0)
    );
    IF v_cnt > 0 THEN RAISE EXCEPTION 'Invoice TongTien mismatch on % rows', v_cnt; END IF;

    -- 4. CHECK_IN_ACTIVE parity with open CHECK_IN sessions
    SELECT COUNT(*) INTO v_cnt
    FROM (
        SELECT MaCheckIn, MaHoiVien, MaChiNhanh FROM public.CHECK_IN WHERE ThoiGianRa IS NULL
        EXCEPT
        SELECT MaCheckIn, MaHoiVien, MaChiNhanh FROM public.CHECK_IN_ACTIVE
    ) diff1;
    IF v_cnt > 0 THEN RAISE EXCEPTION 'CHECK_IN_ACTIVE missing % open check-in rows', v_cnt; END IF;

    -- 5. CHECK_IN_GLOBAL_ID parity with CHECK_IN
    SELECT COUNT(*) INTO v_cnt FROM public.CHECK_IN;
    IF v_cnt <> (SELECT COUNT(*) FROM public.CHECK_IN_GLOBAL_ID) THEN
        RAISE EXCEPTION 'CHECK_IN_GLOBAL_ID count mismatch';
    END IF;

    -- 6. Duplicate active check-in per member
    SELECT COUNT(*) INTO v_cnt
    FROM (
        SELECT MaHoiVien FROM public.CHECK_IN WHERE ThoiGianRa IS NULL GROUP BY MaHoiVien HAVING COUNT(*) > 1
    ) dup;
    IF v_cnt > 0 THEN RAISE EXCEPTION 'Duplicate active check-ins detected: %', v_cnt; END IF;

    -- 7. No invalid constraints
    SELECT COUNT(*) INTO v_cnt FROM pg_constraint WHERE NOT convalidated;
    IF v_cnt > 0 THEN RAISE EXCEPTION 'Unvalidated constraints found: %', v_cnt; END IF;

    -- 8. Materialized views populated
    SELECT COUNT(*) INTO v_cnt FROM public.mv_thong_ke_checkin_thang;
    IF v_cnt = 0 THEN RAISE EXCEPTION 'mv_thong_ke_checkin_thang is empty'; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.mv_doanh_thu_thang_chinhanh;
    IF v_cnt = 0 THEN RAISE EXCEPTION 'mv_doanh_thu_thang_chinhanh is empty'; END IF;
END $$;

