-- Q05: Thống kê số hội viên đang hiện diện tại chi nhánh tại thời điểm 2026-11-15 18:00:00
-- Dùng COUNT(DISTINCT ci.MaHoiVien) để tránh đếm trùng khi 1 hội viên check-in nhiều lần chưa check-out.
-- Bảng CHI_NHANH chưa có cột SucChua nên dùng bảng tham chiếu giả lập HOANG_TEMP_SUC_CHUA_CHI_NHANH (200 người/CN).
SELECT
    cn.MaChiNhanh,
    cn.TenChiNhanh,
    COUNT(DISTINCT ci.MaHoiVien) AS SoHoiVienDangHienDien,
    sc.SucChuaToiDa,
    ROUND((COUNT(DISTINCT ci.MaHoiVien)::numeric / sc.SucChuaToiDa) * 100, 2) AS TyLeLapDayPhanTram
FROM CHI_NHANH cn
JOIN HOANG_TEMP_SUC_CHUA_CHI_NHANH sc ON cn.MaChiNhanh = sc.MaChiNhanh
LEFT JOIN CHECK_IN ci
  ON ci.MaChiNhanh = cn.MaChiNhanh
 AND ci.ThoiGianVao >= TIMESTAMP '2026-11-15 00:00:00'
 AND ci.ThoiGianVao <= TIMESTAMP '2026-11-15 18:00:00'
 AND (ci.ThoiGianRa IS NULL OR ci.ThoiGianRa > TIMESTAMP '2026-11-15 18:00:00')
GROUP BY cn.MaChiNhanh, cn.TenChiNhanh, sc.SucChuaToiDa
ORDER BY TyLeLapDayPhanTram DESC, cn.MaChiNhanh;

