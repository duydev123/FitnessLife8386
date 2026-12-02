-- ============================================================================
-- STEP 5.5: REPORTING OPTIMIZATION — MATERIALIZED VIEWS (S3)
-- Giải quyết Q04 (Thống kê check-in tháng) & Q06-Q07 (Báo cáo doanh thu)
-- Có UNIQUE INDEX để hỗ trợ REFRESH MATERIALIZED VIEW CONCURRENTLY.
-- ============================================================================

-- 1. Materialized View cho Q04: Thống kê lượt check-in theo tháng & chi nhánh
DROP MATERIALIZED VIEW IF EXISTS mv_thong_ke_checkin_thang;
CREATE MATERIALIZED VIEW mv_thong_ke_checkin_thang AS
SELECT
    DATE_TRUNC('month', ci.ThoiGianVao)::date AS Thang,
    ci.MaChiNhanh,
    cn.TenChiNhanh,
    COUNT(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHoiVien) AS SoHoiVienDuyNhat
FROM CHECK_IN ci
JOIN CHI_NHANH cn ON ci.MaChiNhanh = cn.MaChiNhanh
GROUP BY DATE_TRUNC('month', ci.ThoiGianVao)::date, ci.MaChiNhanh, cn.TenChiNhanh;

CREATE UNIQUE INDEX idx_mv_tkci_thang_cn
    ON mv_thong_ke_checkin_thang (Thang, MaChiNhanh);

-- 2. Materialized View cho Q06 & Q07: Báo cáo doanh thu theo tháng, chi nhánh & kênh lập
DROP MATERIALIZED VIEW IF EXISTS mv_doanh_thu_thang_chinhanh;
CREATE MATERIALIZED VIEW mv_doanh_thu_thang_chinhanh AS
SELECT
    DATE_TRUNC('month', hd.NgayLap)::date AS Thang,
    hd.MaChiNhanh,
    cn.TenChiNhanh,
    hd.KenhLap,
    COUNT(*) AS SoHoaDon,
    SUM(hd.TongTien) AS TongTienHang,
    SUM(hd.GiamGia) AS TongGiamGia,
    SUM(hd.ThanhTien) AS DoanhThuThucThu
FROM HOA_DON hd
JOIN CHI_NHANH cn ON hd.MaChiNhanh = cn.MaChiNhanh
WHERE hd.TrangThai = 'Đã thanh toán'
GROUP BY DATE_TRUNC('month', hd.NgayLap)::date, hd.MaChiNhanh, cn.TenChiNhanh, hd.KenhLap;

CREATE UNIQUE INDEX idx_mv_dt_thang_cn_kenh
    ON mv_doanh_thu_thang_chinhanh (Thang, MaChiNhanh, KenhLap);

ANALYZE mv_thong_ke_checkin_thang;
ANALYZE mv_doanh_thu_thang_chinhanh;
