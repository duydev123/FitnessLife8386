-- Q06: Báo cáo doanh thu theo tháng năm 2026 (chỉ tính hóa đơn 'Đã thanh toán')
SELECT
    DATE_TRUNC('month', NgayLap)::date AS Thang,
    COUNT(*) AS SoHoaDon,
    SUM(TongTien) AS TongTienHang,
    SUM(GiamGia) AS TongGiamGia,
    SUM(ThanhTien) AS DoanhThuThucThu
FROM HOA_DON
WHERE TrangThai = 'Đã thanh toán'
  AND NgayLap >= TIMESTAMP '2026-01-01 00:00:00'
  AND NgayLap <  TIMESTAMP '2027-01-01 00:00:00'
GROUP BY DATE_TRUNC('month', NgayLap)::date
ORDER BY Thang;

