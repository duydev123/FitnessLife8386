-- Q01: Kiểm tra hiệu lực gói tập của hội viên tại thời điểm check-in
SELECT
    dk.MaDangKy,
    dk.MaHoiVien,
    dk.MaGoi,
    g.TenGoi,
    g.PhanLoaiDichVu,
    dk.NgayBatDau,
    dk.NgayKetThuc,
    dk.TrangThai
FROM DANG_KY_GOI dk
JOIN GOI_DICH_VU g ON dk.MaGoi = g.MaGoi
WHERE dk.MaHoiVien = 'HV17603'
  AND dk.TrangThai = 'Đang hiệu lực'
  AND dk.NgayBatDau <= CURRENT_DATE
  AND dk.NgayKetThuc >= CURRENT_DATE
ORDER BY dk.NgayKetThuc DESC;

