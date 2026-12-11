-- Q07: Báo cáo doanh thu theo chi nhánh và kênh lập trong Quý 4/2026
SELECT
    hd.MaChiNhanh,
    cn.TenChiNhanh,
    hd.KenhLap,
    COUNT(*) AS SoHoaDon,
    SUM(hd.ThanhTien) AS DoanhThuThucThu
FROM HOA_DON hd
JOIN CHI_NHANH cn ON hd.MaChiNhanh = cn.MaChiNhanh
WHERE hd.TrangThai = 'Đã thanh toán'
  AND hd.NgayLap >= TIMESTAMP '2026-10-01 00:00:00'
  AND hd.NgayLap <  TIMESTAMP '2027-01-01 00:00:00'
GROUP BY hd.MaChiNhanh, cn.TenChiNhanh, hd.KenhLap
ORDER BY DoanhThuThucThu DESC, hd.MaChiNhanh;

