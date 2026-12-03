-- S3 Q07: Đọc từ Materialized View mv_doanh_thu_thang_chinhanh
SELECT
    MaChiNhanh,
    TenChiNhanh,
    KenhLap,
    SUM(SoHoaDon)::bigint AS SoHoaDon,
    SUM(DoanhThuThucThu) AS DoanhThuThucThu
FROM mv_doanh_thu_thang_chinhanh
WHERE Thang >= DATE '2026-10-01'
  AND Thang <  DATE '2027-01-01'
GROUP BY MaChiNhanh, TenChiNhanh, KenhLap
ORDER BY DoanhThuThucThu DESC, MaChiNhanh;

