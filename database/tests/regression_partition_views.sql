-- ============================================================================
-- STEP 5 REGRESSION TESTS (Chạy trên S3 - fitnesslife_hoang_s3)
-- ============================================================================
\set ON_ERROR_STOP on
BEGIN;

-- 1. Kiểm tra dữ liệu CHECK_IN sau Partition Migration (350,000 dòng, không orphan)
SELECT
    CASE WHEN COUNT(*) = 350000 THEN 'PASS' ELSE 'FAIL' END AS test_checkin_count,
    COUNT(*) AS total_rows
FROM CHECK_IN;

-- 2. Kiểm tra tính nhất quán Materialized View mv_thong_ke_checkin_thang vs CHECK_IN gốc
WITH diff_ci AS (
    (
        SELECT Thang, MaChiNhanh, SoLuotCheckIn, SoHoiVienDuyNhat
        FROM mv_thong_ke_checkin_thang
        EXCEPT
        SELECT DATE_TRUNC('month', ThoiGianVao)::date, MaChiNhanh, COUNT(*), COUNT(DISTINCT MaHoiVien)
        FROM CHECK_IN
        GROUP BY DATE_TRUNC('month', ThoiGianVao)::date, MaChiNhanh
    )
    UNION ALL
    (
        SELECT DATE_TRUNC('month', ThoiGianVao)::date, MaChiNhanh, COUNT(*), COUNT(DISTINCT MaHoiVien)
        FROM CHECK_IN
        GROUP BY DATE_TRUNC('month', ThoiGianVao)::date, MaChiNhanh
        EXCEPT
        SELECT Thang, MaChiNhanh, SoLuotCheckIn, SoHoiVienDuyNhat
        FROM mv_thong_ke_checkin_thang
    )
)
SELECT
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS test_mv_checkin_consistency,
    COUNT(*) AS diff_rows
FROM diff_ci;

-- 3. Kiểm tra tính nhất quán Materialized View mv_doanh_thu_thang_chinhanh vs HOA_DON gốc
WITH diff_hd AS (
    (
        SELECT Thang, MaChiNhanh, KenhLap, SoHoaDon, DoanhThuThucThu
        FROM mv_doanh_thu_thang_chinhanh
        EXCEPT
        SELECT DATE_TRUNC('month', NgayLap)::date, MaChiNhanh, KenhLap, COUNT(*), SUM(ThanhTien)
        FROM HOA_DON
        WHERE TrangThai = 'Đã thanh toán'
        GROUP BY DATE_TRUNC('month', NgayLap)::date, MaChiNhanh, KenhLap
    )
    UNION ALL
    (
        SELECT DATE_TRUNC('month', NgayLap)::date, MaChiNhanh, KenhLap, COUNT(*), SUM(ThanhTien)
        FROM HOA_DON
        WHERE TrangThai = 'Đã thanh toán'
        GROUP BY DATE_TRUNC('month', NgayLap)::date, MaChiNhanh, KenhLap
        EXCEPT
        SELECT Thang, MaChiNhanh, KenhLap, SoHoaDon, DoanhThuThucThu
        FROM mv_doanh_thu_thang_chinhanh
    )
)
SELECT
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS test_mv_revenue_consistency,
    COUNT(*) AS diff_rows
FROM diff_hd;

-- 4. Kiểm tra nghiệp vụ Check-in hợp lệ và không hợp lệ
SELECT
    CASE WHEN success = TRUE THEN 'PASS' ELSE 'FAIL' END AS test_checkin_valid,
    message
FROM fn_hoang_thuc_hien_checkin('HV17603', 'CN01', 'Gate-Test', 'QR-Test');

SELECT
    CASE WHEN success = FALSE THEN 'PASS' ELSE 'FAIL' END AS test_checkin_invalid_member,
    message
FROM fn_hoang_thuc_hien_checkin('HV_KHONG_TON_TAI', 'CN01', 'Gate-Test', 'QR-Test');

-- 5. Kiểm tra Partition Routing cho tháng tương lai (2027-04 -> vào check_in_default hoặc partition mới)
INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi)
VALUES ('CI_REG_FUTURE', 'HV17603', 'CN01', TIMESTAMP '2027-04-15 18:00:00', 'Gate-Test', 'QR-Test');

SELECT
    CASE WHEN COUNT(*) = 1 THEN 'PASS' ELSE 'FAIL' END AS test_default_partition_routing
FROM check_in_default
WHERE MaCheckIn = 'CI_REG_FUTURE';

ROLLBACK;

