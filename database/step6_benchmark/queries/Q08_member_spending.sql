-- Q08: Tra cứu tổng chi tiêu và hạng của một hội viên (đối chiếu HOA_DON thực tế)
SELECT
    hv.MaHoiVien,
    hv.HoTen,
    hh.TenHang,
    hv.TongChiTieuNam,
    hv.DiemTichLuy,
    COUNT(hd.MaHoaDon) AS SoHoaDonDaThanhToan,
    COALESCE(SUM(hd.ThanhTien), 0) AS TongChiTieuLichSu
FROM HOI_VIEN hv
JOIN HANG_HOI_VIEN hh ON hv.MaHang = hh.MaHang
LEFT JOIN HOA_DON hd
  ON hv.MaHoiVien = hd.MaHoiVien
 AND hd.TrangThai = 'Đã thanh toán'
WHERE hv.MaHoiVien = 'HV17603'
GROUP BY hv.MaHoiVien, hv.HoTen, hh.TenHang, hv.TongChiTieuNam, hv.DiemTichLuy;

