-- ============================================================================
-- STEP 7B: ATOMIC INVOICE PAYMENT, CANCELLATION & STOCK TRANSFER PROCEDURES
-- File: database/step7_inventory_procedures.sql
-- Decisions: DEC-05, DEC-06 (Hardened for SEC-01 — SECURITY DEFINER, no GUC trust)
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- ============================================================================
-- PHẦN 1: BẢO VỆ HÓA ĐƠN CÓ SẢN PHẨM & THỦ TỤC THANH TOÁN / HỦY (DEC-05)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_yeu_cau_proc_cho_hoa_don_san_pham()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.TrangThai = 'Đã thanh toán'
           AND NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = CURRENT_USER AND (rolsuper OR rolname = 'fitnesslife_migrator'))
           AND CURRENT_USER = SESSION_USER THEN
            RAISE EXCEPTION 'Không được chèn trực tiếp hóa đơn Đã thanh toán từ vai trò ứng dụng (%)', SESSION_USER;
        END IF;
        RETURN NEW;
    END IF;

    IF OLD.TrangThai IS DISTINCT FROM NEW.TrangThai
       AND (NEW.TrangThai = 'Đã thanh toán' OR (OLD.TrangThai = 'Đã thanh toán' AND NEW.TrangThai = 'Đã hủy')) THEN
        IF EXISTS (SELECT 1 FROM public.CHI_TIET_SAN_PHAM WHERE MaHoaDon = NEW.MaHoaDon)
           AND CURRENT_USER = SESSION_USER
           AND NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = CURRENT_USER AND (rolsuper OR rolname = 'fitnesslife_migrator')) THEN
            RAISE EXCEPTION 'Hóa đơn có sản phẩm (%) phải thanh toán/hủy qua sp_thanh_toan_hoa_don hoặc sp_huy_hoa_don', NEW.MaHoaDon;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_hd_yeu_cau_sp_kho ON HOA_DON;
CREATE TRIGGER trg_hd_yeu_cau_sp_kho
BEFORE INSERT OR UPDATE OF TrangThai ON HOA_DON
FOR EACH ROW EXECUTE FUNCTION fn_yeu_cau_proc_cho_hoa_don_san_pham();


CREATE OR REPLACE PROCEDURE sp_thanh_toan_hoa_don(
    p_MaHoaDon          VARCHAR(20),
    p_HinhThucThanhToan VARCHAR(20) DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_hd         RECORD;
    v_item_count INTEGER;
    v_sp         RECORD;
    v_ton        INTEGER;
BEGIN
    SELECT * INTO v_hd
    FROM public.HOA_DON
    WHERE MaHoaDon = p_MaHoaDon
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy hóa đơn %', p_MaHoaDon;
    END IF;

    IF v_hd.TrangThai <> 'Chưa thanh toán' THEN
        RAISE EXCEPTION 'Hóa đơn % đang ở trạng thái %, không thể thanh toán', p_MaHoaDon, v_hd.TrangThai;
    END IF;

    SELECT
        (SELECT COUNT(*) FROM public.CHI_TIET_SAN_PHAM WHERE MaHoaDon = p_MaHoaDon) +
        (SELECT COUNT(*) FROM public.CHI_TIET_DICH_VU WHERE MaHoaDon = p_MaHoaDon)
    INTO v_item_count;

    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'Hóa đơn % chưa có chi tiết sản phẩm hoặc dịch vụ', p_MaHoaDon;
    END IF;

    -- Lock TON_KHO in deterministic MaSanPham order and deduct stock
    FOR v_sp IN
        SELECT MaSanPham, SoLuong
        FROM public.CHI_TIET_SAN_PHAM
        WHERE MaHoaDon = p_MaHoaDon
        ORDER BY MaSanPham ASC
    LOOP
        SELECT SoLuongTon INTO v_ton
        FROM public.TON_KHO
        WHERE MaSanPham = v_sp.MaSanPham
          AND MaChiNhanh = v_hd.MaChiNhanh
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Sản phẩm % chưa có tồn kho tại chi nhánh %', v_sp.MaSanPham, v_hd.MaChiNhanh;
        END IF;

        IF v_ton < v_sp.SoLuong THEN
            RAISE EXCEPTION 'Tồn kho sản phẩm % tại chi nhánh % không đủ (còn %, cần %)',
                v_sp.MaSanPham, v_hd.MaChiNhanh, v_ton, v_sp.SoLuong;
        END IF;

        UPDATE public.TON_KHO
        SET SoLuongTon = SoLuongTon - v_sp.SoLuong
        WHERE MaSanPham = v_sp.MaSanPham
          AND MaChiNhanh = v_hd.MaChiNhanh;
    END LOOP;

    UPDATE public.HOA_DON
    SET TrangThai = 'Đã thanh toán',
        HinhThucThanhToan = COALESCE(p_HinhThucThanhToan, HinhThucThanhToan)
    WHERE MaHoaDon = p_MaHoaDon;
END;
$$;


CREATE OR REPLACE PROCEDURE sp_huy_hoa_don(
    p_MaHoaDon    VARCHAR(20),
    p_LyDoHuy     VARCHAR(255),
    p_HoanTraKho  BOOLEAN DEFAULT FALSE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_hd          RECORD;
    v_used_pt     BOOLEAN;
    v_sp          RECORD;
BEGIN
    IF p_LyDoHuy IS NULL OR LENGTH(TRIM(p_LyDoHuy)) = 0 THEN
        RAISE EXCEPTION 'Hủy hóa đơn % bắt buộc phải có lý do hủy', p_MaHoaDon;
    END IF;

    SELECT * INTO v_hd
    FROM public.HOA_DON
    WHERE MaHoaDon = p_MaHoaDon
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy hóa đơn %', p_MaHoaDon;
    END IF;

    IF v_hd.TrangThai = 'Đã hủy' THEN
        RAISE EXCEPTION 'Hóa đơn % đã bị hủy trước đó', p_MaHoaDon;
    END IF;

    IF v_hd.TrangThai = 'Đã thanh toán' THEN
        SELECT EXISTS(
            SELECT 1
            FROM public.DANG_KY_GOI d
            JOIN public.GOI_DICH_VU g ON g.MaGoi = d.MaGoi
            WHERE d.MaHoaDon = p_MaHoaDon
              AND g.SoBuoiPT IS NOT NULL
              AND d.SoBuoiConLai < g.SoBuoiPT
        ) INTO v_used_pt;

        IF v_used_pt THEN
            RAISE EXCEPTION 'Không thể hủy tự động hóa đơn % vì gói PT liên kết đã sử dụng buổi tập', p_MaHoaDon;
        END IF;

        IF p_HoanTraKho THEN
            FOR v_sp IN
                SELECT MaSanPham, SoLuong
                FROM public.CHI_TIET_SAN_PHAM
                WHERE MaHoaDon = p_MaHoaDon
                ORDER BY MaSanPham ASC
            LOOP
                INSERT INTO public.TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon)
                VALUES (v_sp.MaSanPham, v_hd.MaChiNhanh, v_sp.SoLuong)
                ON CONFLICT (MaSanPham, MaChiNhanh)
                DO UPDATE SET SoLuongTon = public.TON_KHO.SoLuongTon + EXCLUDED.SoLuongTon;
            END LOOP;
        END IF;
    END IF;

    UPDATE public.HOA_DON
    SET TrangThai = 'Đã hủy',
        NgayHuy   = CURRENT_TIMESTAMP,
        LyDoHuy   = p_LyDoHuy
    WHERE MaHoaDon = p_MaHoaDon;
END;
$$;


-- ============================================================================
-- PHẦN 2: THỦ TỤC CHUYỂN KHO NGUYÊN TỬ (DEC-06)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_bao_ve_trang_thai_chuyen_kho()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.TrangThai IS DISTINCT FROM NEW.TrangThai
       AND CURRENT_USER = SESSION_USER
       AND NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = CURRENT_USER AND (rolsuper OR rolname = 'fitnesslife_migrator')) THEN
        RAISE EXCEPTION 'Trạng thái phiếu chuyển kho % chỉ được cập nhật qua các thủ tục chuyển kho chính thức', OLD.MaPhieu;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_pck_bao_ve_trang_thai ON PHIEU_CHUYEN_KHO;
CREATE TRIGGER trg_pck_bao_ve_trang_thai
BEFORE UPDATE OF TrangThai ON PHIEU_CHUYEN_KHO
FOR EACH ROW EXECUTE FUNCTION fn_bao_ve_trang_thai_chuyen_kho();


CREATE OR REPLACE FUNCTION fn_bao_ve_chitiet_chuyen_kho()
RETURNS TRIGGER AS $$
DECLARE
    v_ma_phieu VARCHAR(20);
    v_status   VARCHAR(20);
BEGIN
    v_ma_phieu := CASE WHEN TG_OP = 'DELETE' THEN OLD.MaPhieu ELSE NEW.MaPhieu END;

    SELECT TrangThai INTO v_status
    FROM public.PHIEU_CHUYEN_KHO
    WHERE MaPhieu = v_ma_phieu;

    IF v_status IS DISTINCT FROM 'Chờ duyệt' THEN
        RAISE EXCEPTION 'Không thể thay đổi chi tiết phiếu chuyển kho % khi trạng thái là %', v_ma_phieu, v_status;
    END IF;

    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_ctpck_bao_ve ON CHI_TIET_PHIEU_CHUYEN_KHO;
CREATE TRIGGER trg_ctpck_bao_ve
BEFORE INSERT OR UPDATE OR DELETE ON CHI_TIET_PHIEU_CHUYEN_KHO
FOR EACH ROW EXECUTE FUNCTION fn_bao_ve_chitiet_chuyen_kho();


CREATE OR REPLACE PROCEDURE sp_tao_phieu_chuyen_kho(
    p_MaPhieu         VARCHAR(20),
    p_MaChiNhanhXuat  VARCHAR(10),
    p_MaChiNhanhNhap  VARCHAR(10),
    p_MaNhanVien      VARCHAR(15)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.PHIEU_CHUYEN_KHO (MaPhieu, MaChiNhanhXuat, MaChiNhanhNhap, MaNhanVien, NgayDieuChuyen, TrangThai)
    VALUES (p_MaPhieu, p_MaChiNhanhXuat, p_MaChiNhanhNhap, p_MaNhanVien, CURRENT_TIMESTAMP, 'Chờ duyệt');
END;
$$;


CREATE OR REPLACE PROCEDURE sp_xuat_phieu_chuyen_kho(p_MaPhieu VARCHAR(20))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_pck       RECORD;
    v_cnt       INTEGER;
    v_item      RECORD;
    v_ton       INTEGER;
BEGIN
    SELECT * INTO v_pck
    FROM public.PHIEU_CHUYEN_KHO
    WHERE MaPhieu = p_MaPhieu
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy phiếu chuyển kho %', p_MaPhieu;
    END IF;

    IF v_pck.TrangThai <> 'Chờ duyệt' THEN
        RAISE EXCEPTION 'Phiếu % đang ở trạng thái %, chỉ xuất kho từ Chờ duyệt', p_MaPhieu, v_pck.TrangThai;
    END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.CHI_TIET_PHIEU_CHUYEN_KHO WHERE MaPhieu = p_MaPhieu;
    IF v_cnt = 0 THEN
        RAISE EXCEPTION 'Phiếu chuyển kho % chưa có chi tiết sản phẩm', p_MaPhieu;
    END IF;

    FOR v_item IN
        SELECT MaSanPham, SoLuong
        FROM public.CHI_TIET_PHIEU_CHUYEN_KHO
        WHERE MaPhieu = p_MaPhieu
        ORDER BY MaSanPham ASC
    LOOP
        SELECT SoLuongTon INTO v_ton
        FROM public.TON_KHO
        WHERE MaSanPham = v_item.MaSanPham
          AND MaChiNhanh = v_pck.MaChiNhanhXuat
        FOR UPDATE;

        IF NOT FOUND OR v_ton < v_item.SoLuong THEN
            RAISE EXCEPTION 'Tồn kho xuất không đủ cho sản phẩm % tại chi nhánh % (còn %, cần %)',
                v_item.MaSanPham, v_pck.MaChiNhanhXuat, COALESCE(v_ton, 0), v_item.SoLuong;
        END IF;

        UPDATE public.TON_KHO
        SET SoLuongTon = SoLuongTon - v_item.SoLuong
        WHERE MaSanPham = v_item.MaSanPham
          AND MaChiNhanh = v_pck.MaChiNhanhXuat;
    END LOOP;

    UPDATE public.PHIEU_CHUYEN_KHO
    SET TrangThai = 'Đang chuyển'
    WHERE MaPhieu = p_MaPhieu;
END;
$$;


CREATE OR REPLACE PROCEDURE sp_nhan_phieu_chuyen_kho(p_MaPhieu VARCHAR(20))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_pck   RECORD;
    v_item  RECORD;
BEGIN
    SELECT * INTO v_pck
    FROM public.PHIEU_CHUYEN_KHO
    WHERE MaPhieu = p_MaPhieu
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy phiếu chuyển kho %', p_MaPhieu;
    END IF;

    IF v_pck.TrangThai <> 'Đang chuyển' THEN
        RAISE EXCEPTION 'Phiếu % đang ở trạng thái %, chỉ nhận kho từ Đang chuyển', p_MaPhieu, v_pck.TrangThai;
    END IF;

    FOR v_item IN
        SELECT MaSanPham, SoLuong
        FROM public.CHI_TIET_PHIEU_CHUYEN_KHO
        WHERE MaPhieu = p_MaPhieu
        ORDER BY MaSanPham ASC
    LOOP
        INSERT INTO public.TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon)
        VALUES (v_item.MaSanPham, v_pck.MaChiNhanhNhap, v_item.SoLuong)
        ON CONFLICT (MaSanPham, MaChiNhanh)
        DO UPDATE SET SoLuongTon = public.TON_KHO.SoLuongTon + EXCLUDED.SoLuongTon;
    END LOOP;

    UPDATE public.PHIEU_CHUYEN_KHO
    SET TrangThai = 'Hoàn thành'
    WHERE MaPhieu = p_MaPhieu;
END;
$$;


CREATE OR REPLACE PROCEDURE sp_huy_phieu_chuyen_kho(
    p_MaPhieu             VARCHAR(20),
    p_HangDaHoanVeKho     BOOLEAN DEFAULT FALSE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_pck   RECORD;
    v_item  RECORD;
BEGIN
    SELECT * INTO v_pck
    FROM public.PHIEU_CHUYEN_KHO
    WHERE MaPhieu = p_MaPhieu
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy phiếu chuyển kho %', p_MaPhieu;
    END IF;

    IF v_pck.TrangThai IN ('Hoàn thành', 'Hủy') THEN
        RAISE EXCEPTION 'Không thể hủy phiếu chuyển kho % khi trạng thái là %', p_MaPhieu, v_pck.TrangThai;
    END IF;

    IF v_pck.TrangThai = 'Đang chuyển' THEN
        IF NOT p_HangDaHoanVeKho THEN
            RAISE EXCEPTION 'Hủy phiếu đang chuyển % yêu cầu xác nhận hàng đã hoàn về kho xuất (p_HangDaHoanVeKho = TRUE)', p_MaPhieu;
        END IF;

        FOR v_item IN
            SELECT MaSanPham, SoLuong
            FROM public.CHI_TIET_PHIEU_CHUYEN_KHO
            WHERE MaPhieu = p_MaPhieu
            ORDER BY MaSanPham ASC
        LOOP
            UPDATE public.TON_KHO
            SET SoLuongTon = SoLuongTon + v_item.SoLuong
            WHERE MaSanPham = v_item.MaSanPham
              AND MaChiNhanh = v_pck.MaChiNhanhXuat;
        END LOOP;
    END IF;

    UPDATE public.PHIEU_CHUYEN_KHO
    SET TrangThai = 'Hủy'
    WHERE MaPhieu = p_MaPhieu;
END;
$$;

COMMIT;
