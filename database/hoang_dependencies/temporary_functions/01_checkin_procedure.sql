-- ============================================================================
-- TEMPORARY DEPENDENCY — BENCHMARK ONLY
-- Sở hữu nghiệp vụ chính thức: Nhóm / Backend Check-in
-- Mục đích: Cung cấp hàm thực hiện trọn gói nghiệp vụ check-in (Q02) để đo
--           transaction latency và concurrency load test trong Bước 5 & 6.
-- ============================================================================

CREATE SEQUENCE IF NOT EXISTS seq_hoang_checkin_id START WITH 1000000 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION fn_hoang_thuc_hien_checkin(
    p_ma_hv      VARCHAR(15),
    p_ma_cn      VARCHAR(10),
    p_cua        VARCHAR(50) DEFAULT 'Cổng chính A',
    p_thiet_bi   VARCHAR(50) DEFAULT 'QR-Scanner-01'
)
RETURNS TABLE (
    success      BOOLEAN,
    ma_checkin   VARCHAR(25),
    message      TEXT
) AS $$
DECLARE
    v_hv_exists  BOOLEAN;
    v_cn_status  VARCHAR(30);
    v_has_pkg    BOOLEAN;
    v_ma_ci      VARCHAR(25);
BEGIN
    -- 1. Kiểm tra hội viên tồn tại
    SELECT EXISTS(SELECT 1 FROM HOI_VIEN WHERE MaHoiVien = p_ma_hv)
    INTO v_hv_exists;

    IF NOT v_hv_exists THEN
        RETURN QUERY SELECT FALSE, NULL::VARCHAR(25), 'Hội viên không tồn tại'::TEXT;
        RETURN;
    END IF;

    -- 2. Kiểm tra chi nhánh đang hoạt động
    SELECT TrangThai INTO v_cn_status
    FROM CHI_NHANH
    WHERE MaChiNhanh = p_ma_cn;

    IF NOT FOUND OR v_cn_status <> 'Đang hoạt động' THEN
        RETURN QUERY SELECT FALSE, NULL::VARCHAR(25), 'Chi nhánh không hoạt động hoặc không tồn tại'::TEXT;
        RETURN;
    END IF;

    -- 3. Kiểm tra gói tập còn hiệu lực tại thời điểm hiện tại
    SELECT EXISTS(
        SELECT 1
        FROM DANG_KY_GOI
        WHERE MaHoiVien = p_ma_hv
          AND TrangThai = 'Đang hiệu lực'
          AND CURRENT_DATE BETWEEN NgayBatDau AND NgayKetThuc
    ) INTO v_has_pkg;

    IF NOT v_has_pkg THEN
        RETURN QUERY SELECT FALSE, NULL::VARCHAR(25), 'Hội viên không có gói tập đang hiệu lực'::TEXT;
        RETURN;
    END IF;

    -- 4. Ghi nhận check-in
    v_ma_ci := 'CI_BENCH_' || nextval('seq_hoang_checkin_id');

    INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi)
    VALUES (v_ma_ci, p_ma_hv, p_ma_cn, CURRENT_TIMESTAMP, NULL, p_cua, p_thiet_bi);

    RETURN QUERY SELECT TRUE, v_ma_ci, 'Check-in thành công'::TEXT;
END;
$$ LANGUAGE plpgsql;

