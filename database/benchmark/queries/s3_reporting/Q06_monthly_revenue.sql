-- S3 Q06: Đọc từ Materialized View mv_doanh_thu_thang_chinhanh
SELECT
    Thang,
    SUM(SoHoaDon)::bigint AS SoHoaDon,
    SUM(TongTienHang) AS TongTienHang,
    SUM(TongGiamGia) AS TongGiamGia,
    SUM(DoanhThuThucThu) AS DoanhThuThucThu
FROM mv_doanh_thu_thang_chinhanh
WHERE Thang >= DATE '2026-01-01'
  AND Thang <  DATE '2027-01-01'
GROUP BY Thang
ORDER BY Thang;

