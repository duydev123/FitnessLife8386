-- Q03: Tra cứu lịch sử check-in gần nhất của một hội viên trong 6 tháng
SELECT
    ci.MaCheckIn,
    ci.MaChiNhanh,
    cn.TenChiNhanh,
    ci.ThoiGianVao,
    ci.ThoiGianRa,
    ci.CuaKiemSoat,
    ci.ThietBi
FROM CHECK_IN ci
JOIN CHI_NHANH cn ON ci.MaChiNhanh = cn.MaChiNhanh
WHERE ci.MaHoiVien = 'HV17603'
  AND ci.ThoiGianVao >= TIMESTAMP '2026-06-01 00:00:00'
  AND ci.ThoiGianVao <  TIMESTAMP '2026-12-03 00:00:00'
ORDER BY ci.ThoiGianVao DESC
LIMIT 20;

