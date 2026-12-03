-- S3 Q04: Đọc từ Materialized View mv_thong_ke_checkin_thang
SELECT
    Thang,
    MaChiNhanh,
    TenChiNhanh,
    SoLuotCheckIn,
    SoHoiVienDuyNhat
FROM mv_thong_ke_checkin_thang
WHERE Thang >= DATE '2026-01-01'
  AND Thang <  DATE '2027-01-01'
ORDER BY Thang DESC, MaChiNhanh;

