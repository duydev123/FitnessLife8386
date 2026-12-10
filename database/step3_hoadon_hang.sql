-- ============================================================================
-- STEP 3: ĐỒNG BỘ THUỘC TÍNH SUY DIỄN & GIẢI BÀI TOÁN 4 (VĐ-04)
-- File: database/step3_hoadon_hang.sql
-- Hệ quản trị: PostgreSQL 16
-- Hệ thống: FitLife Hub (Nhóm ADB.24C03.14)
-- Tương thích 100% với schema trong database/table.sql
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- ============================================================================
-- SECTION 0: BẢO ĐẢM CỘT PT TƯƠNG THÍCH & DỌN DẸP TRIGGER / FUNCTION CŨ
-- ============================================================================
ALTER TABLE GOI_DICH_VU
    ADD COLUMN IF NOT EXISTS SoBuoiPT INTEGER NULL
    CHECK (SoBuoiPT IS NULL OR SoBuoiPT > 0);

ALTER TABLE DANG_KY_GOI
    ADD COLUMN IF NOT EXISTS SoBuoiConLai INTEGER NOT NULL DEFAULT 0
    CHECK (SoBuoiConLai >= 0);
DROP TRIGGER IF EXISTS trg_hd_tinh_thanhtien ON HOA_DON;
DROP TRIGGER IF EXISTS trg_hd_bao_ve_da_thanh_toan ON HOA_DON;
DROP TRIGGER IF EXISTS trg_ctsp_bao_ve_hd ON CHI_TIET_SAN_PHAM;
DROP TRIGGER IF EXISTS trg_ctdv_bao_ve_hd ON CHI_TIET_DICH_VU;
DROP TRIGGER IF EXISTS trg_ctsp_capnhat_tongtien_hd ON CHI_TIET_SAN_PHAM;
DROP TRIGGER IF EXISTS trg_ctdv_capnhat_tongtien_hd ON CHI_TIET_DICH_VU;
DROP TRIGGER IF EXISTS trg_dkg_tinh_ngayketthuc ON DANG_KY_GOI;
DROP TRIGGER IF EXISTS trg_hd_capnhat_diem_hang ON HOA_DON;
DROP TRIGGER IF EXISTS trg_kich_hoat_goi_sau_thanh_toan ON HOA_DON;

DROP FUNCTION IF EXISTS fn_tinh_thanhtien_hoadon() CASCADE;
DROP FUNCTION IF EXISTS fn_bao_ve_hoadon_da_thanh_toan() CASCADE;
DROP FUNCTION IF EXISTS fn_bao_ve_chitiet_hoa_don() CASCADE;
DROP FUNCTION IF EXISTS fn_capnhat_tongtien_hoadon() CASCADE;
DROP FUNCTION IF EXISTS fn_tinh_ngayketthuc_dangkygoi() CASCADE;
DROP FUNCTION IF EXISTS fn_xet_hang_hoivien(NUMERIC) CASCADE;
DROP FUNCTION IF EXISTS fn_tinh_giamgia_theo_hang(VARCHAR, NUMERIC) CASCADE;
DROP FUNCTION IF EXISTS fn_capnhat_diem_hang_hoivien() CASCADE;
DROP FUNCTION IF EXISTS fn_kich_hoat_dangkygoi_sau_thanh_toan() CASCADE;
DROP FUNCTION IF EXISTS fn_dong_bo_tong_chi_tieu_nam(INTEGER) CASCADE;


-- ============================================================================
-- PHẦN 1: ĐỒNG BỘ TongTien VÀ ThanhTien TRÊN HOA_DON
-- ============================================================================

-- 1.1. Kiểm tra 0 <= GiamGia <= TongTien và tự động tính ThanhTien = TongTien - GiamGia
CREATE OR REPLACE FUNCTION fn_tinh_thanhtien_hoadon()
RETURNS TRIGGER AS $$
BEGIN
    NEW.TongTien := COALESCE(NEW.TongTien, 0);
    NEW.GiamGia  := COALESCE(NEW.GiamGia, 0);

    IF NEW.GiamGia < 0 THEN
        RAISE EXCEPTION 'GiamGia khong duoc am: %', NEW.GiamGia;
    END IF;

    IF NEW.GiamGia > NEW.TongTien THEN
        RAISE EXCEPTION 'GiamGia (%) khong duoc lon hon TongTien (%)', NEW.GiamGia, NEW.TongTien;
    END IF;

    NEW.ThanhTien := GREATEST(NEW.TongTien - NEW.GiamGia, 0);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_hd_tinh_thanhtien
BEFORE INSERT OR UPDATE OF TongTien, GiamGia ON HOA_DON
FOR EACH ROW
EXECUTE FUNCTION fn_tinh_thanhtien_hoadon();


-- 1.2. Tự động cộng tổng ThanhTien từ CHI_TIET_SAN_PHAM + CHI_TIET_DICH_VU vào HOA_DON.TongTien
CREATE OR REPLACE FUNCTION fn_capnhat_tongtien_hoadon()
RETURNS TRIGGER AS $$
DECLARE
    v_ma_hd   VARCHAR(20);
    v_tong_sp NUMERIC(15, 2);
    v_tong_dv NUMERIC(15, 2);
BEGIN
    v_ma_hd := CASE WHEN TG_OP = 'DELETE' THEN OLD.MaHoaDon ELSE NEW.MaHoaDon END;

    SELECT COALESCE(SUM(ThanhTien), 0)
    INTO v_tong_sp
    FROM CHI_TIET_SAN_PHAM
    WHERE MaHoaDon = v_ma_hd;

    SELECT COALESCE(SUM(ThanhTien), 0)
    INTO v_tong_dv
    FROM CHI_TIET_DICH_VU
    WHERE MaHoaDon = v_ma_hd;

    UPDATE HOA_DON
    SET TongTien = v_tong_sp + v_tong_dv
    WHERE MaHoaDon = v_ma_hd;

    -- Nếu UPDATE đổi MaHoaDon, đồng bộ lại cả hóa đơn cũ
    IF TG_OP = 'UPDATE' AND OLD.MaHoaDon IS DISTINCT FROM NEW.MaHoaDon THEN
        SELECT COALESCE(SUM(ThanhTien), 0)
        INTO v_tong_sp
        FROM CHI_TIET_SAN_PHAM
        WHERE MaHoaDon = OLD.MaHoaDon;

        SELECT COALESCE(SUM(ThanhTien), 0)
        INTO v_tong_dv
        FROM CHI_TIET_DICH_VU
        WHERE MaHoaDon = OLD.MaHoaDon;

        UPDATE HOA_DON
        SET TongTien = v_tong_sp + v_tong_dv
        WHERE MaHoaDon = OLD.MaHoaDon;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ctsp_capnhat_tongtien_hd
AFTER INSERT OR UPDATE OR DELETE ON CHI_TIET_SAN_PHAM
FOR EACH ROW
EXECUTE FUNCTION fn_capnhat_tongtien_hoadon();

CREATE TRIGGER trg_ctdv_capnhat_tongtien_hd
AFTER INSERT OR UPDATE OR DELETE ON CHI_TIET_DICH_VU
FOR EACH ROW
EXECUTE FUNCTION fn_capnhat_tongtien_hoadon();


-- ============================================================================
-- PHẦN 2: ĐỒNG BỘ NgayKetThuc TRÊN DANG_KY_GOI
-- ============================================================================

-- Tự động tra cứu GOI_DICH_VU.ThoiHanSuDung để tính NgayKetThuc khi INSERT/UPDATE DANG_KY_GOI
-- REV-03: Đồng bộ kích hoạt nếu HOA_DON liên kết đã ở trạng thái 'Đã thanh toán'
CREATE OR REPLACE FUNCTION fn_tinh_ngayketthuc_dangkygoi()
RETURNS TRIGGER AS $$
DECLARE
    v_thoi_han   INTEGER;
    v_so_buoi_pt INTEGER;
    v_hd_status  VARCHAR(20);
BEGIN
    SELECT ThoiHanSuDung, SoBuoiPT
    INTO v_thoi_han, v_so_buoi_pt
    FROM GOI_DICH_VU
    WHERE MaGoi = NEW.MaGoi;

    IF TG_OP = 'INSERT' THEN
        SELECT TrangThai INTO v_hd_status
        FROM HOA_DON
        WHERE MaHoaDon = NEW.MaHoaDon;

        IF v_hd_status = 'Đã hủy' THEN
            RAISE EXCEPTION 'Khong the tao DANG_KY_GOI cho hoa don da huy: %', NEW.MaHoaDon;
        END IF;

        IF v_hd_status = 'Đã thanh toán' AND NEW.TrangThai = 'Chờ thanh toán' THEN
            NEW.TrangThai := 'Đang hiệu lực';
            NEW.NgayBatDau := CURRENT_DATE;
            NEW.SoBuoiConLai := COALESCE(v_so_buoi_pt, 0);
        END IF;
    END IF;

    IF v_thoi_han IS NOT NULL AND v_thoi_han > 0 THEN
        NEW.NgayKetThuc := NEW.NgayBatDau + v_thoi_han;
    ELSIF NEW.NgayKetThuc IS NULL THEN
        -- Gói vé lẻ (ThoiHanSuDung IS NULL): hiệu lực trong ngày
        NEW.NgayKetThuc := NEW.NgayBatDau;
    END IF;

    IF NEW.NgayKetThuc < NEW.NgayBatDau THEN
        RAISE EXCEPTION 'NgayKetThuc (%) phai >= NgayBatDau (%)', NEW.NgayKetThuc, NEW.NgayBatDau;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dkg_tinh_ngayketthuc
BEFORE INSERT OR UPDATE OF MaGoi, NgayBatDau ON DANG_KY_GOI
FOR EACH ROW
EXECUTE FUNCTION fn_tinh_ngayketthuc_dangkygoi();


-- ============================================================================
-- PHẦN 3: GIẢI QUYẾT VĐ-04 - ĐIỂM TÍCH LŨY, TỔNG CHI TIÊU NĂM & HẠNG HỘI VIÊN
-- ============================================================================

-- 3.1. Hàm xét hạng hội viên dựa trên Tổng chi tiêu năm so với bảng HANG_HOI_VIEN
CREATE OR REPLACE FUNCTION fn_xet_hang_hoivien(p_tong_chi_tieu NUMERIC)
RETURNS VARCHAR(10) AS $$
DECLARE
    v_ma_hang VARCHAR(10);
BEGIN
    SELECT MaHang
    INTO v_ma_hang
    FROM HANG_HOI_VIEN
    WHERE DieuKienChiTieu <= COALESCE(p_tong_chi_tieu, 0)
    ORDER BY DieuKienChiTieu DESC
    LIMIT 1;

    -- Tra ve NULL (UNRANKED) neu chua dat nguong hang thap nhat
    RETURN v_ma_hang;
END;
$$ LANGUAGE plpgsql;


-- 3.2. Hàm tiện ích tính số tiền giảm giá theo hạng hiện tại của hội viên
-- Lưu ý: HANG_HOI_VIEN.TyLeChietKhau lưu dạng thập phân 0..1 (vd: 0.050, 0.100, 0.150)
CREATE OR REPLACE FUNCTION fn_tinh_giamgia_theo_hang(
    p_ma_hoi_vien VARCHAR,
    p_tong_tien   NUMERIC
)
RETURNS NUMERIC AS $$
DECLARE
    v_ty_le NUMERIC(4, 3);
BEGIN
    IF p_ma_hoi_vien IS NULL OR p_tong_tien IS NULL OR p_tong_tien <= 0 THEN
        RETURN 0;
    END IF;

    SELECT hh.TyLeChietKhau
    INTO v_ty_le
    FROM HOI_VIEN hv
    JOIN HANG_HOI_VIEN hh ON hv.MaHang = hh.MaHang
    WHERE hv.MaHoiVien = p_ma_hoi_vien;

    IF NOT FOUND OR v_ty_le IS NULL THEN
        RETURN 0;
    END IF;

    RETURN ROUND(p_tong_tien * v_ty_le, 0);
END;
$$ LANGUAGE plpgsql;


-- 3.3. Trigger xử lý tăng/giảm trực tiếp TongChiTieuNam, DiemTichLuy & MaHang (VĐ-04)
CREATE OR REPLACE FUNCTION fn_capnhat_diem_hang_hoivien()
RETURNS TRIGGER AS $$
DECLARE
    v_gia_tri_hd        NUMERIC(15, 2);
    v_diem_hd           INTEGER;
    v_tong_chi_tieu_moi NUMERIC(15, 2);
    v_diem_moi          INTEGER;
    v_hang_moi          VARCHAR(10);
    v_so_goi_huy        INTEGER;
BEGIN
    IF NEW.MaHoiVien IS NULL THEN
        RETURN NULL;
    END IF;

    v_gia_tri_hd := COALESCE(NEW.ThanhTien, 0);
    v_diem_hd    := FLOOR(v_gia_tri_hd / 100000)::INTEGER;

    -- Case 1: Hóa đơn chuyển sang 'Đã thanh toán' (từ trạng thái khác hoặc INSERT thẳng)
    IF NEW.TrangThai = 'Đã thanh toán'
       AND (TG_OP = 'INSERT' OR OLD.TrangThai IS DISTINCT FROM 'Đã thanh toán') THEN

        -- DB-02: Chỉ cộng dồn TongChiTieuNam cho hóa đơn trong năm hiện tại
        UPDATE HOI_VIEN
        SET TongChiTieuNam = TongChiTieuNam + CASE
                WHEN EXTRACT(YEAR FROM NEW.NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)
                THEN v_gia_tri_hd ELSE 0 END,
            DiemTichLuy    = DiemTichLuy + v_diem_hd
        WHERE MaHoiVien = NEW.MaHoiVien
        RETURNING TongChiTieuNam, DiemTichLuy INTO v_tong_chi_tieu_moi, v_diem_moi;

        v_hang_moi := fn_xet_hang_hoivien(v_tong_chi_tieu_moi);

        UPDATE HOI_VIEN
        SET MaHang = v_hang_moi
        WHERE MaHoiVien = NEW.MaHoiVien;

        RAISE NOTICE '[VĐ-04] Thanh toán HOA_DON %: +%đ, +% điểm -> TongChiTieuNam=%, DiemTichLuy=%, MaHang=%',
            NEW.MaHoaDon, v_gia_tri_hd, v_diem_hd, v_tong_chi_tieu_moi, v_diem_moi, v_hang_moi;

    -- Case 2: Hóa đơn chuyển sang 'Đã hủy' sau khi đã thanh toán
    ELSIF NEW.TrangThai = 'Đã hủy'
          AND TG_OP = 'UPDATE'
          AND OLD.TrangThai = 'Đã thanh toán' THEN

        IF NEW.NgayHuy IS NULL OR NEW.LyDoHuy IS NULL OR LENGTH(TRIM(NEW.LyDoHuy)) = 0 THEN
            RAISE EXCEPTION 'Huy hoa don % bat buoc co NgayHuy va LyDoHuy', NEW.MaHoaDon;
        END IF;

        v_gia_tri_hd := COALESCE(OLD.ThanhTien, 0);
        v_diem_hd    := FLOOR(v_gia_tri_hd / 100000)::INTEGER;

        UPDATE HOI_VIEN
        SET TongChiTieuNam = GREATEST(TongChiTieuNam - CASE
                WHEN EXTRACT(YEAR FROM OLD.NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)
                THEN v_gia_tri_hd ELSE 0 END, 0),
            DiemTichLuy    = GREATEST(DiemTichLuy - v_diem_hd, 0)
        WHERE MaHoiVien = NEW.MaHoiVien
        RETURNING TongChiTieuNam, DiemTichLuy INTO v_tong_chi_tieu_moi, v_diem_moi;

        v_hang_moi := fn_xet_hang_hoivien(v_tong_chi_tieu_moi);

        UPDATE HOI_VIEN
        SET MaHang = v_hang_moi
        WHERE MaHoiVien = NEW.MaHoiVien;

        -- Hủy các gói đăng ký liên kết với hóa đơn này
        UPDATE DANG_KY_GOI
        SET TrangThai = 'Đã hủy'
        WHERE MaHoaDon = NEW.MaHoaDon
          AND TrangThai IN ('Chờ thanh toán', 'Đang hiệu lực', 'Tạm dừng');

        GET DIAGNOSTICS v_so_goi_huy = ROW_COUNT;

        RAISE NOTICE '[VĐ-04] Hủy HOA_DON %: -%đ, -% điểm -> TongChiTieuNam=%, DiemTichLuy=%, MaHang=% (Hủy % gói)',
            NEW.MaHoaDon, v_gia_tri_hd, v_diem_hd, v_tong_chi_tieu_moi, v_diem_moi, v_hang_moi, v_so_goi_huy;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_hd_capnhat_diem_hang
AFTER INSERT OR UPDATE OF TrangThai, ThanhTien, NgayHuy, LyDoHuy ON HOA_DON
FOR EACH ROW
EXECUTE FUNCTION fn_capnhat_diem_hang_hoivien();


-- ============================================================================
-- PHẦN 4: TỰ ĐỘNG KÍCH HOẠT GÓI ĐĂNG KÝ KHI HÓA ĐƠN THANH TOÁN
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_kich_hoat_dangkygoi_sau_thanh_toan()
RETURNS TRIGGER AS $$
DECLARE
    v_dk          RECORD;
    v_thoi_han    INTEGER;
    v_so_buoi_pt  INTEGER;
    v_ngay_kt     DATE;
BEGIN
    FOR v_dk IN
        SELECT MaDangKy, MaGoi
        FROM DANG_KY_GOI
        WHERE MaHoaDon = NEW.MaHoaDon
          AND TrangThai = 'Chờ thanh toán'
    LOOP
        SELECT ThoiHanSuDung, SoBuoiPT
        INTO v_thoi_han, v_so_buoi_pt
        FROM GOI_DICH_VU
        WHERE MaGoi = v_dk.MaGoi;

        IF v_thoi_han IS NOT NULL AND v_thoi_han > 0 THEN
            v_ngay_kt := CURRENT_DATE + v_thoi_han;
        ELSE
            v_ngay_kt := CURRENT_DATE;
        END IF;

        -- DB-01: Khởi tạo SoBuoiConLai từ GOI_DICH_VU.SoBuoiPT khi kích hoạt lần đầu
        UPDATE DANG_KY_GOI
        SET TrangThai    = 'Đang hiệu lực',
            NgayBatDau   = CURRENT_DATE,
            NgayKetThuc  = v_ngay_kt,
            SoBuoiConLai = COALESCE(v_so_buoi_pt, 0)
        WHERE MaDangKy = v_dk.MaDangKy;
    END LOOP;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kich_hoat_goi_sau_thanh_toan
AFTER UPDATE OF TrangThai ON HOA_DON
FOR EACH ROW
WHEN (OLD.TrangThai IS DISTINCT FROM 'Đã thanh toán' AND NEW.TrangThai = 'Đã thanh toán')
EXECUTE FUNCTION fn_kich_hoat_dangkygoi_sau_thanh_toan();


-- ============================================================================
-- PHẦN 5: REV-02 BẤT BIẾN HÓA ĐƠN ĐÃ THANH TOÁN & CHUYỂN NĂM TÀI CHÍNH
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_bao_ve_hoadon_da_thanh_toan()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.TrangThai = 'Đã hủy' THEN
        RAISE EXCEPTION 'Hoa don % da huy khong the chinh sua', OLD.MaHoaDon;
    END IF;

    IF OLD.TrangThai = 'Đã thanh toán' THEN
        IF NEW.TrangThai NOT IN ('Đã thanh toán', 'Đã hủy') THEN
            RAISE EXCEPTION 'Hoa don da thanh toán % khong the chuyen ve trang thai %', OLD.MaHoaDon, NEW.TrangThai;
        END IF;

        IF NEW.MaHoiVien IS DISTINCT FROM OLD.MaHoiVien
           OR NEW.MaChiNhanh IS DISTINCT FROM OLD.MaChiNhanh
           OR NEW.MaNhanVien IS DISTINCT FROM OLD.MaNhanVien
           OR NEW.NgayLap IS DISTINCT FROM OLD.NgayLap
           OR NEW.TongTien IS DISTINCT FROM OLD.TongTien
           OR NEW.GiamGia IS DISTINCT FROM OLD.GiamGia
           OR NEW.ThanhTien IS DISTINCT FROM OLD.ThanhTien
           OR NEW.KenhLap IS DISTINCT FROM OLD.KenhLap
           OR NEW.HinhThucThanhToan IS DISTINCT FROM OLD.HinhThucThanhToan THEN
            RAISE EXCEPTION 'Hoa don da thanh toán % la bat bien doi voi cac truong tai chinh va tham chieu', OLD.MaHoaDon;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_hd_bao_ve_da_thanh_toan
BEFORE UPDATE ON HOA_DON
FOR EACH ROW
EXECUTE FUNCTION fn_bao_ve_hoadon_da_thanh_toan();


CREATE OR REPLACE FUNCTION fn_bao_ve_chitiet_hoa_don()
RETURNS TRIGGER AS $$
DECLARE
    v_status_old VARCHAR(20);
    v_status_new VARCHAR(20);
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        SELECT TrangThai INTO v_status_old
        FROM HOA_DON
        WHERE MaHoaDon = OLD.MaHoaDon;

        IF v_status_old IN ('Đã thanh toán', 'Đã hủy') THEN
            RAISE EXCEPTION 'Khong the thay doi/di chuyen chi tiet tu hoa don % khi trang thai la %', OLD.MaHoaDon, v_status_old;
        END IF;
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        SELECT TrangThai INTO v_status_new
        FROM HOA_DON
        WHERE MaHoaDon = NEW.MaHoaDon;

        IF v_status_new IN ('Đã thanh toán', 'Đã hủy') THEN
            RAISE EXCEPTION 'Khong the them/di chuyen chi tiet vao hoa don % khi trang thai la %', NEW.MaHoaDon, v_status_new;
        END IF;
    END IF;

    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ctsp_bao_ve_hd
BEFORE INSERT OR UPDATE OR DELETE ON CHI_TIET_SAN_PHAM
FOR EACH ROW
EXECUTE FUNCTION fn_bao_ve_chitiet_hoa_don();

CREATE TRIGGER trg_ctdv_bao_ve_hd
BEFORE INSERT OR UPDATE OR DELETE ON CHI_TIET_DICH_VU
FOR EACH ROW
EXECUTE FUNCTION fn_bao_ve_chitiet_hoa_don();


-- Hàm đồng bộ lại TongChiTieuNam theo năm dương lịch (phục vụ chuyển năm)
-- Không tự ý hạ hạng hoặc xóa DiemTichLuy khi chưa có quyết định nghiệp vụ
CREATE OR REPLACE FUNCTION fn_dong_bo_tong_chi_tieu_nam(
    p_nam INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER
)
RETURNS INTEGER AS $$
DECLARE
    v_updated INTEGER;
BEGIN
    UPDATE HOI_VIEN hv
    SET TongChiTieuNam = COALESCE(s.tong_nam, 0)
    FROM (
        SELECT hv2.MaHoiVien,
               COALESCE(SUM(hd.ThanhTien), 0) AS tong_nam
        FROM HOI_VIEN hv2
        LEFT JOIN HOA_DON hd
          ON hd.MaHoiVien = hv2.MaHoiVien
         AND hd.TrangThai = 'Đã thanh toán'
         AND EXTRACT(YEAR FROM hd.NgayLap) = p_nam
        GROUP BY hv2.MaHoiVien
    ) s
    WHERE hv.MaHoiVien = s.MaHoiVien
      AND hv.TongChiTieuNam IS DISTINCT FROM s.tong_nam;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN v_updated;
END;
$$ LANGUAGE plpgsql;

COMMIT;
