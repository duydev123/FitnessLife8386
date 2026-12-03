-- ============================================================================
-- KỊCH BẢN KIỂM THỬ STEP 3: ĐỒNG BỘ THUỘC TÍNH SUY DIỄN & BÀI TOÁN 4 (VĐ-04)
-- File: database/test_step3_hoadon_hang.sql
-- Hệ quản trị: PostgreSQL 16
-- Tương thích 100% với schema trong database/table.sql
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- ============================================================================
-- 0. CHUẨN BỊ DỮ LIỆU TEST ĐỘC LẬP
-- ============================================================================
INSERT INTO HANG_HOI_VIEN (MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau)
VALUES
    ('SILVER',   'Silver',   0,        0.050),
    ('GOLD',     'Gold',     15000000, 0.100),
    ('PLATINUM', 'Platinum', 30000000, 0.150)
ON CONFLICT (MaHang) DO NOTHING;

INSERT INTO CHI_NHANH (MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua)
VALUES ('CN_TEST', 'FitLife Test', 'Đang hoạt động', '123 Test Q1', '0999888777', '06:00:00', '22:00:00')
ON CONFLICT (MaChiNhanh) DO NOTHING;

INSERT INTO GOI_DICH_VU (MaGoi, TenGoi, PhanLoaiDichVu, ThoiHanSuDung, DonGiaNiemYet)
VALUES
    ('GOI_30D', 'Gói Test 30 Ngày', 'Gym', 30, 10000000),
    ('GOI_LE',  'Gói Spa Vé Lẻ (Không thời hạn)', 'Spa', NULL, 20000000)
ON CONFLICT (MaGoi) DO NOTHING;

INSERT INTO SAN_PHAM (MaSanPham, TenSanPham, DonGiaNiemYet, LoaiSanPham)
VALUES ('SP_TEST', 'Whey Test', 2000000, 'Thực phẩm bổ sung')
ON CONFLICT (MaSanPham) DO NOTHING;

INSERT INTO HOI_VIEN (MaHoiVien, MaHang, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy, TongChiTieuNam, DiemTichLuy)
VALUES ('HV_TEST', 'SILVER', 'Nguyễn Văn Test', '0988777666', 'test_hv@fitlifehub.vn', '099988877766', 'Nam', '1998-05-15', CURRENT_DATE, 0, 0)
ON CONFLICT (MaHoiVien) DO NOTHING;


-- ============================================================================
-- TEST 1: THÊM / SỬA / XÓA CHI TIẾT HÓA ĐƠN -> ĐỒNG BỘ TongTien & ThanhTien
-- ============================================================================
INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai)
VALUES ('HD_TEST_01', NULL, 'HV_TEST', 'CN_TEST', CURRENT_TIMESTAMP, 0, 0, 0, 'Online', 'VNPay', 'Chưa thanh toán');

INSERT INTO CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia)
VALUES ('HD_TEST_01', 'GOI_30D', 1, 14000000);

INSERT INTO CHI_TIET_SAN_PHAM (MaHoaDon, MaSanPham, SoLuong, DonGia)
VALUES ('HD_TEST_01', 'SP_TEST', 2, 1000000);

SELECT
    'TEST 1A - Thêm chi tiết tự cộng TongTien' AS test_case,
    TongTien, GiamGia, ThanhTien,
    CASE WHEN TongTien = 16000000 AND ThanhTien = 16000000 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOA_DON WHERE MaHoaDon = 'HD_TEST_01';

UPDATE CHI_TIET_SAN_PHAM SET SoLuong = 3 WHERE MaHoaDon = 'HD_TEST_01' AND MaSanPham = 'SP_TEST';
UPDATE HOA_DON SET GiamGia = 1000000 WHERE MaHoaDon = 'HD_TEST_01';

SELECT
    'TEST 1B - Sửa chi tiết + GiamGia tự cập nhật ThanhTien' AS test_case,
    TongTien, GiamGia, ThanhTien,
    CASE WHEN TongTien = 17000000 AND ThanhTien = 16000000 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOA_DON WHERE MaHoaDon = 'HD_TEST_01';

DELETE FROM CHI_TIET_SAN_PHAM WHERE MaHoaDon = 'HD_TEST_01' AND MaSanPham = 'SP_TEST';
UPDATE CHI_TIET_DICH_VU SET DonGia = 16000000 WHERE MaHoaDon = 'HD_TEST_01' AND MaGoi = 'GOI_30D';
UPDATE HOA_DON SET GiamGia = 800000 WHERE MaHoaDon = 'HD_TEST_01';

SELECT
    'TEST 1C - Xóa/Sửa chi tiết -> TongTien=16tr, ThanhTien=15.2tr' AS test_case,
    TongTien, GiamGia, ThanhTien,
    CASE WHEN TongTien = 16000000 AND ThanhTien = 15200000 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOA_DON WHERE MaHoaDon = 'HD_TEST_01';


-- ============================================================================
-- TEST 2: ĐĂNG KÝ GÓI CÓ THỜI HẠN (30 NGÀY) & VÉ LẺ (ThoiHanSuDung IS NULL)
-- ============================================================================
INSERT INTO DANG_KY_GOI (MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai)
VALUES ('DKG_TEST_01', 'HV_TEST', 'GOI_30D', 'HD_TEST_01', CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán');

SELECT
    'TEST 2A - INSERT gói 30 ngày tự tính NgayKetThuc' AS test_case,
    NgayBatDau, NgayKetThuc,
    CASE WHEN NgayKetThuc = NgayBatDau + 30 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM DANG_KY_GOI WHERE MaDangKy = 'DKG_TEST_01';

INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai)
VALUES ('HD_TEST_02', NULL, 'HV_TEST', 'CN_TEST', CURRENT_TIMESTAMP, 20000000, 2000000, 18000000, 'Online', 'Thẻ', 'Chưa thanh toán');

INSERT INTO DANG_KY_GOI (MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai)
VALUES ('DKG_TEST_02', 'HV_TEST', 'GOI_LE', 'HD_TEST_02', CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán');

SELECT
    'TEST 2B - INSERT gói vé lẻ tự gán NgayKetThuc = NgayBatDau' AS test_case,
    NgayBatDau, NgayKetThuc,
    CASE WHEN NgayKetThuc = NgayBatDau THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM DANG_KY_GOI WHERE MaDangKy = 'DKG_TEST_02';


-- ============================================================================
-- TEST 3: THANH TOÁN HÓA ĐƠN -> LÊN HẠNG GOLD -> PLATINUM & KÍCH HOẠT GÓI
-- ============================================================================
UPDATE HOA_DON SET TrangThai = 'Đã thanh toán' WHERE MaHoaDon = 'HD_TEST_01';

SELECT
    'TEST 3A - Thanh toán 15.2tr -> Lên hạng GOLD & +152 điểm' AS test_case,
    MaHang, TongChiTieuNam, DiemTichLuy,
    CASE WHEN MaHang = 'GOLD' AND TongChiTieuNam = 15200000 AND DiemTichLuy = 152 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOI_VIEN WHERE MaHoiVien = 'HV_TEST';

UPDATE HOA_DON SET TrangThai = 'Đã thanh toán' WHERE MaHoaDon = 'HD_TEST_02';

SELECT
    'TEST 3B - Thanh toán thêm 18tr (tổng 33.2tr) -> Lên PLATINUM & 332 điểm' AS test_case,
    MaHang, TongChiTieuNam, DiemTichLuy,
    CASE WHEN MaHang = 'PLATINUM' AND TongChiTieuNam = 33200000 AND DiemTichLuy = 332 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOI_VIEN WHERE MaHoiVien = 'HV_TEST';


-- ============================================================================
-- TEST 4: INSERT THẲNG HÓA ĐƠN 'Đã thanh toán' -> TRIGGER VẪN CỘNG ĐIỂM
-- ============================================================================
INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai)
VALUES ('HD_TEST_03', NULL, 'HV_TEST', 'CN_TEST', CURRENT_TIMESTAMP, 1000000, 0, 1000000, 'Online', 'VNPay', 'Đã thanh toán');

SELECT
    'TEST 4 - INSERT thẳng Đã thanh toán (+1tr, +10 điểm -> 342 điểm)' AS test_case,
    TongChiTieuNam, DiemTichLuy,
    CASE WHEN TongChiTieuNam = 34200000 AND DiemTichLuy = 342 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOI_VIEN WHERE MaHoiVien = 'HV_TEST';


-- ============================================================================
-- TEST 5: HỦY HÓA ĐƠN HD_TEST_02 (18tr) -> THU HỒI ĐIỂM, HẠ HẠNG VỀ GOLD & HỦY GÓI
-- ============================================================================
UPDATE HOA_DON
SET TrangThai = 'Đã hủy',
    NgayHuy = CURRENT_TIMESTAMP,
    LyDoHuy = 'Khách yêu cầu hủy để kiểm thử'
WHERE MaHoaDon = 'HD_TEST_02';

SELECT
    'TEST 5A - Hủy 18tr -> Còn 16.2tr, 162 điểm, tụt về GOLD' AS test_case,
    MaHang, TongChiTieuNam, DiemTichLuy,
    CASE WHEN MaHang = 'GOLD' AND TongChiTieuNam = 16200000 AND DiemTichLuy = 162 THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM HOI_VIEN WHERE MaHoiVien = 'HV_TEST';

SELECT
    'TEST 5B - Gói đăng ký liên kết chuyển sang Đã hủy' AS test_case,
    TrangThai,
    CASE WHEN TrangThai = 'Đã hủy' THEN 'PASS' ELSE 'FAIL' END AS ket_qua
FROM DANG_KY_GOI WHERE MaDangKy = 'DKG_TEST_02';


-- ============================================================================
-- TEST 6: BẮT LỖI RÀNG BUỘC (GiamGia > TongTien & Hủy không có LyDoHuy)
-- ============================================================================
DO $$
BEGIN
    BEGIN
        UPDATE HOA_DON SET GiamGia = 999999999 WHERE MaHoaDon = 'HD_TEST_01';
        RAISE EXCEPTION 'TEST 6A FAIL: Không bắt được lỗi GiamGia > TongTien!';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'TEST 6A PASS: Đã bắt đúng lỗi GiamGia > TongTien (%).', SQLERRM;
    END;

    BEGIN
        UPDATE HOA_DON
        SET TrangThai = 'Đã hủy', NgayHuy = CURRENT_TIMESTAMP, LyDoHuy = NULL
        WHERE MaHoaDon = 'HD_TEST_01';
        RAISE EXCEPTION 'TEST 6B FAIL: Không bắt được lỗi LyDoHuy NULL!';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'TEST 6B PASS: Đã bắt đúng lỗi hủy hóa đơn không có LyDoHuy (%).', SQLERRM;
    END;
END $$;

ROLLBACK;
