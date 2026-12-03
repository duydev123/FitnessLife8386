-- Q04: Thống kê lượt check-in theo tháng & chi nhánh trong năm 2026
SELECT
    DATE_TRUNC('month', ci.ThoiGianVao)::date AS Thang,
    ci.MaChiNhanh,
    cn.TenChiNhanh,
    COUNT(*) AS SoLuotCheckIn,
    COUNT(DISTINCT ci.MaHoiVien) AS SoHoiVienDuyNhat
FROM CHECK_IN ci
JOIN CHI_NHANH cn ON ci.MaChiNhanh = cn.MaChiNhanh
WHERE ci.ThoiGianVao >= TIMESTAMP '2026-01-01 00:00:00'
  AND ci.ThoiGianVao <  TIMESTAMP '2027-01-01 00:00:00'
GROUP BY DATE_TRUNC('month', ci.ThoiGianVao)::date, ci.MaChiNhanh, cn.TenChiNhanh
ORDER BY Thang DESC, ci.MaChiNhanh;

