-- Bước 0: Xóa dữ liệu cũ — KHÔNG truncate HANG_HOI_VIEN (bảng danh mục)
TRUNCATE LICH_HEN_PT, LICH_SU_CONG_TAC, DANG_KY_GOI, GOI_DICH_VU,
         NHAN_VIEN, HOI_VIEN, CHI_NHANH CASCADE;

-- Bước 1: Seed bảng danh mục HANG_HOI_VIEN
INSERT INTO HANG_HOI_VIEN (MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau)
VALUES ('SILVER',   'Silver',   0,          0.000),
       ('GOLD',     'Gold',     10000000,   0.050),
       ('PLATINUM', 'Platinum', 30000000,   0.100)
ON CONFLICT (MaHang) DO NOTHING;

-- Bước 2: Chi nhánh
INSERT INTO CHI_NHANH (MaChiNhanh, TenChiNhanh, DiaChi, SoDienThoai, GioMoCua, GioDongCua, TrangThai)
VALUES ('CN01','FitLife Q1','Q1','0901111111','06:00','22:00','Đang hoạt động'),
       ('CN02','FitLife Q2','Q2','0901111112','06:00','22:00','Đang hoạt động');

-- Bước 3: PT NV001
INSERT INTO NHAN_VIEN (MaNhanVien, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, DiaChi,
                       LoaiNhanVien, MucLuongCoBan, MaChiNhanh)
VALUES ('NV001','Trần Văn PT','0902222222','pt@fit.vn','123456789012','Nam',
        '1990-01-01','Q1','HLV', 8000000,'CN01');

-- Bước 4: Lịch sử công tác
INSERT INTO LICH_SU_CONG_TAC (MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh)
VALUES ('LS01','NV001','CN01','2025-01-01','2025-04-15 23:59:59','HLV'),
       ('LS02','NV001','CN02','2025-04-16 00:00:00', NULL,        'HLV');

-- Bước 5: Gói PT
INSERT INTO GOI_DICH_VU (MaGoi, TenGoi, PhanLoaiDichVu, ThoiHanSuDung, DonGiaNiemYet, SoBuoiPT)
VALUES ('G_PT10','Gói PT 10 buổi','PT 1-1', 90, 5000000, 10);

-- Bước 6: Hội viên
INSERT INTO HOI_VIEN (MaHoiVien, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy,
                     TongChiTieuNam, DiemTichLuy, MaHang)
VALUES ('HV001','Nguyễn A','0911111111','a@x.vn','111111111111','Nam','1995-01-01','2025-01-01',0,0,'SILVER'),
       ('HV002','Nguyễn B','0922222222','b@x.vn','222222222222','Nữ', '1996-01-01','2025-01-01',0,0,'SILVER');

-- Bước 7: Hóa đơn test
INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap,
                     TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai)
VALUES ('HD_TEST1','NV001','HV001','CN01', CURRENT_TIMESTAMP,
        5000000, 0, 5000000, 'Offline', 'Tiền mặt', 'Đã thanh toán'),
       ('HD_TEST2','NV001','HV002','CN01', CURRENT_TIMESTAMP,
        5000000, 0, 5000000, 'Offline', 'Tiền mặt', 'Đã thanh toán');

-- Bước 8: Đăng ký gói PT
INSERT INTO DANG_KY_GOI (MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, SoBuoiConLai, TrangThai)
VALUES ('DK01','HV001','G_PT10','HD_TEST1','2025-04-01','2025-06-30',10,'Đang hiệu lực'),
       ('DK02','HV002','G_PT10','HD_TEST2','2025-04-01','2025-06-30',10,'Đang hiệu lực');

-- Kiểm tra nhanh
SELECT 'HANG_HOI_VIEN' AS Bang, COUNT(*) FROM HANG_HOI_VIEN
UNION ALL SELECT 'HOI_VIEN',    COUNT(*) FROM HOI_VIEN
UNION ALL SELECT 'DANG_KY_GOI', COUNT(*) FROM DANG_KY_GOI
UNION ALL SELECT 'LICH_SU_CONG_TAC', COUNT(*) FROM LICH_SU_CONG_TAC;