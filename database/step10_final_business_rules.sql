-- ============================================================================
-- FitnessLife8386 — Phase 2.4.3: Final Business Remediation (DEC-09 & DEC-10)
-- File: database/step10_final_business_rules.sql
-- Target: PostgreSQL 16 (Additive & idempotent migration)
-- ============================================================================

-- ============================================================================
-- TASK A — DEC-09: Inventory Warning Threshold per (MaChiNhanh, MaSanPham)
-- ============================================================================

-- Migration assumption: DEFAULT 10 aligns with Stitch branch-inventory UI prototype (LOW_STOCK_THRESHOLD = 10)
-- and preserves all existing TON_KHO.SoLuongTon values without modifying stock accounting.
ALTER TABLE public.TON_KHO
    ADD COLUMN IF NOT EXISTS NguongCanhBao INTEGER NOT NULL DEFAULT 10;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.ton_kho'::regclass
          AND conname = 'ck_tonkho_nguongcanhbao'
    ) THEN
        ALTER TABLE public.TON_KHO
            ADD CONSTRAINT CK_TonKho_NguongCanhBao CHECK (NguongCanhBao >= 0);
    END IF;
END
$$;

-- Reusable derived inventory status view (never stores redundant status column)
CREATE OR REPLACE VIEW public.v_ton_kho_chi_nhanh AS
SELECT
    tk.MaChiNhanh,
    tk.MaSanPham,
    sp.TenSanPham,
    sp.LoaiSanPham,
    sp.DonGiaNiemYet,
    tk.SoLuongTon,
    tk.NguongCanhBao,
    CASE
        WHEN tk.SoLuongTon = 0 THEN 'Hết hàng'
        WHEN tk.SoLuongTon <= tk.NguongCanhBao THEN 'Sắp hết hàng'
        ELSE 'Bình thường'
    END AS TrangThaiTonKho
FROM public.TON_KHO tk
JOIN public.SAN_PHAM sp ON sp.MaSanPham = tk.MaSanPham;

-- Protected threshold update procedure (updates ONLY NguongCanhBao, never SoLuongTon)
CREATE OR REPLACE PROCEDURE public.sp_cap_nhat_nguong_canh_bao_ton_kho(
    IN p_MaChiNhanh    VARCHAR(10),
    IN p_MaSanPham     VARCHAR(15),
    IN p_NguongCanhBao INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_NguongCanhBao IS NULL THEN
        RAISE EXCEPTION 'Ngưỡng cảnh báo tồn kho không được để trống (NULL)' USING ERRCODE = '22004';
    END IF;

    IF p_NguongCanhBao < 0 THEN
        RAISE EXCEPTION 'Ngưỡng cảnh báo tồn kho (%) phải >= 0', p_NguongCanhBao USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh) THEN
        RAISE EXCEPTION 'Chi nhánh % không tồn tại', p_MaChiNhanh USING ERRCODE = '23503';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.SAN_PHAM WHERE MaSanPham = p_MaSanPham) THEN
        RAISE EXCEPTION 'Sản phẩm % không tồn tại', p_MaSanPham USING ERRCODE = '23503';
    END IF;

    UPDATE public.TON_KHO
    SET NguongCanhBao = p_NguongCanhBao
    WHERE MaChiNhanh = p_MaChiNhanh
      AND MaSanPham  = p_MaSanPham;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy bản ghi tồn kho cho sản phẩm % tại chi nhánh %',
            p_MaSanPham, p_MaChiNhanh USING ERRCODE = 'P0002';
    END IF;
END;
$$;

-- ============================================================================
-- TASK B — DEC-10: Branch Service Suspension Enforcement
-- ============================================================================

-- B1. Guard pending invoice service-item creation at the selling branch
CREATE OR REPLACE FUNCTION public.fn_ctdv_kiem_tra_dich_vu_chi_nhanh()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_ma_cn     VARCHAR(10);
    v_hd_tt     VARCHAR(20);
    v_dv_tt     VARCHAR(20);
BEGIN
    SELECT MaChiNhanh, TrangThai
    INTO v_ma_cn, v_hd_tt
    FROM public.HOA_DON
    WHERE MaHoaDon = NEW.MaHoaDon;

    IF NOT FOUND THEN
        RETURN NEW; -- Let FK constraint handle missing invoice
    END IF;

    IF v_hd_tt = 'Chưa thanh toán' THEN
        SELECT TrangThai
        INTO v_dv_tt
        FROM public.DICH_VU_CHI_NHANH
        WHERE MaChiNhanh = v_ma_cn
          AND MaGoi      = NEW.MaGoi
        FOR SHARE;

        IF FOUND AND v_dv_tt = 'Tạm ngừng' THEN
            RAISE EXCEPTION 'Dịch vụ % hiện đang tạm ngừng tại chi nhánh %, không thể lập đơn mua mới',
                NEW.MaGoi, v_ma_cn USING ERRCODE = 'P0001';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ctdv_kiem_tra_dich_vu_cn ON public.CHI_TIET_DICH_VU;
CREATE TRIGGER trg_ctdv_kiem_tra_dich_vu_cn
    BEFORE INSERT OR UPDATE OF MaGoi ON public.CHI_TIET_DICH_VU
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_ctdv_kiem_tra_dich_vu_chi_nhanh();

-- B2. Enforce branch-service availability at atomic payment boundary (sp_thanh_toan_hoa_don)
-- Lock order: HOA_DON (FOR UPDATE) -> DICH_VU_CHI_NHANH (FOR SHARE, MaGoi ASC) -> TON_KHO (FOR UPDATE, MaSanPham ASC)
CREATE OR REPLACE PROCEDURE public.sp_thanh_toan_hoa_don(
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
    v_dv         RECORD;
    v_dv_tt      VARCHAR(20);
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

    -- Lock and verify branch service availability for every service line item (ordered by MaGoi ASC)
    FOR v_dv IN
        SELECT MaGoi
        FROM public.CHI_TIET_DICH_VU
        WHERE MaHoaDon = p_MaHoaDon
        ORDER BY MaGoi ASC
    LOOP
        SELECT TrangThai INTO v_dv_tt
        FROM public.DICH_VU_CHI_NHANH
        WHERE MaChiNhanh = v_hd.MaChiNhanh
          AND MaGoi      = v_dv.MaGoi
        FOR SHARE;

        IF FOUND AND v_dv_tt = 'Tạm ngừng' THEN
            RAISE EXCEPTION 'Không thể thanh toán hóa đơn %: dịch vụ % hiện đang tạm ngừng tại chi nhánh %',
                p_MaHoaDon, v_dv.MaGoi, v_hd.MaChiNhanh USING ERRCODE = 'P0001';
        END IF;
    END LOOP;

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

-- B3. Integrate branch-service availability into PT booking & rescheduling (F-03 + DEC-10)
-- Blocks INSERT of new 'Đã đặt' appointments AND any rescheduling (MaChiNhanh/MaNhanVien/NgayTap/BatDau/KetThuc/MaDangKy)
-- whose destination branch-service is 'Tạm ngừng', while preserving unchanged appointments, completion, and cancellation.
CREATE OR REPLACE FUNCTION public.fn_kiem_tra_goi_pt_lich_hen()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_ma_hv                VARCHAR(15);
    v_ma_goi               VARCHAR(15);
    v_phan_loai            VARCHAR(20);
    v_dkg_tt               VARCHAR(20);
    v_ngay_bd              DATE;
    v_ngay_kt              DATE;
    v_cn_tt                VARCHAR(30);
    v_gio_mo               TIME;
    v_gio_dong             TIME;
    v_dv_tt                VARCHAR(20);
    v_is_scheduling_change BOOLEAN := FALSE;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.TrangThai = 'Đã hoàn thành' THEN
        IF NEW.TrangThai IS DISTINCT FROM OLD.TrangThai
           OR NEW.MaDangKy IS DISTINCT FROM OLD.MaDangKy
           OR NEW.MaHoiVien IS DISTINCT FROM OLD.MaHoiVien
           OR NEW.MaChiNhanh IS DISTINCT FROM OLD.MaChiNhanh
           OR NEW.MaNhanVien IS DISTINCT FROM OLD.MaNhanVien
           OR NEW.NgayTap IS DISTINCT FROM OLD.NgayTap
           OR NEW.BatDau IS DISTINCT FROM OLD.BatDau
           OR NEW.KetThuc IS DISTINCT FROM OLD.KetThuc THEN
            RAISE EXCEPTION 'Không thể thay đổi thông tin hoặc trạng thái của lịch hẹn đã hoàn thành %', OLD.MaLichHen;
        END IF;
    END IF;

    IF NEW.TrangThai = 'Đã đặt' THEN
        IF NEW.MaDangKy IS NULL THEN
            RAISE EXCEPTION 'Lịch hẹn PT (%) ở trạng thái Đã đặt phải gắn MaDangKy hợp lệ', NEW.MaLichHen;
        END IF;

        SELECT dkg.MaHoiVien, dkg.MaGoi, g.PhanLoaiDichVu, dkg.TrangThai, dkg.NgayBatDau, dkg.NgayKetThuc
        INTO v_ma_hv, v_ma_goi, v_phan_loai, v_dkg_tt, v_ngay_bd, v_ngay_kt
        FROM public.DANG_KY_GOI dkg
        JOIN public.GOI_DICH_VU g ON g.MaGoi = dkg.MaGoi
        WHERE dkg.MaDangKy = NEW.MaDangKy;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Không tìm thấy gói đăng ký %', NEW.MaDangKy;
        END IF;

        IF v_ma_hv <> NEW.MaHoiVien THEN
            RAISE EXCEPTION 'Gói đăng ký % thuộc hội viên %, không phải %', NEW.MaDangKy, v_ma_hv, NEW.MaHoiVien;
        END IF;

        IF v_phan_loai <> 'PT 1-1' THEN
            RAISE EXCEPTION 'Gói đăng ký % thuộc loại %, không phải PT 1-1', NEW.MaDangKy, v_phan_loai;
        END IF;

        v_is_scheduling_change := (TG_OP = 'INSERT')
            OR (OLD.TrangThai IS DISTINCT FROM NEW.TrangThai)
            OR (NEW.MaChiNhanh IS DISTINCT FROM OLD.MaChiNhanh)
            OR (NEW.MaNhanVien IS DISTINCT FROM OLD.MaNhanVien)
            OR (NEW.NgayTap    IS DISTINCT FROM OLD.NgayTap)
            OR (NEW.BatDau     IS DISTINCT FROM OLD.BatDau)
            OR (NEW.KetThuc    IS DISTINCT FROM OLD.KetThuc)
            OR (NEW.MaDangKy   IS DISTINCT FROM OLD.MaDangKy);

        IF v_is_scheduling_change THEN
            IF v_dkg_tt <> 'Đang hiệu lực' OR NEW.NgayTap < v_ngay_bd OR NEW.NgayTap > v_ngay_kt THEN
                RAISE EXCEPTION 'Gói đăng ký % (%) không còn hiệu lực vào ngày %', NEW.MaDangKy, v_dkg_tt, NEW.NgayTap USING ERRCODE = 'P0001';
            END IF;

            SELECT TrangThai, GioMoCua, GioDongCua
            INTO v_cn_tt, v_gio_mo, v_gio_dong
            FROM public.CHI_NHANH
            WHERE MaChiNhanh = NEW.MaChiNhanh;

            IF NOT FOUND OR v_cn_tt <> 'Đang hoạt động' THEN
                RAISE EXCEPTION 'Chi nhánh % không ở trạng thái Đang hoạt động', NEW.MaChiNhanh USING ERRCODE = 'P0001';
            END IF;

            IF NEW.BatDau < v_gio_mo OR NEW.KetThuc > v_gio_dong THEN
                RAISE EXCEPTION 'Khung giờ %-% ngoài giờ hoạt động (% - %) của CN %',
                    NEW.BatDau, NEW.KetThuc, v_gio_mo, v_gio_dong, NEW.MaChiNhanh USING ERRCODE = 'P0001';
            END IF;

            SELECT TrangThai INTO v_dv_tt
            FROM public.DICH_VU_CHI_NHANH
            WHERE MaChiNhanh = NEW.MaChiNhanh
              AND MaGoi      = v_ma_goi
            FOR SHARE;

            IF FOUND AND v_dv_tt = 'Tạm ngừng' THEN
                RAISE EXCEPTION 'Dịch vụ % hiện đang tạm ngừng tại chi nhánh %, không thể đặt hoặc dời lịch PT',
                    v_ma_goi, NEW.MaChiNhanh USING ERRCODE = 'P0001';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lhpt_kiem_tra_goi_pt ON public.LICH_HEN_PT;
CREATE TRIGGER trg_lhpt_kiem_tra_goi_pt
    BEFORE INSERT OR UPDATE OF MaHoiVien, MaDangKy, TrangThai, MaChiNhanh, MaNhanVien, NgayTap, BatDau, KetThuc
    ON public.LICH_HEN_PT
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_kiem_tra_goi_pt_lich_hen();

CREATE OR REPLACE PROCEDURE public.sp_dat_lich_hen_pt(
    p_MaLichHen    VARCHAR(20),
    p_MaHoiVien    VARCHAR(15),
    p_MaNhanVien   VARCHAR(15),
    p_MaChiNhanh   VARCHAR(10),
    p_NgayTap      DATE,
    p_BatDau       TIME,
    p_KetThuc      TIME
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_LoaiNV      VARCHAR(30);
    v_GioMoCua    TIME;
    v_GioDongCua  TIME;
    v_MaDangKy    VARCHAR(20);
    v_MaGoi       VARCHAR(15);
    v_DvTrangThai VARCHAR(20);
BEGIN
    -- 0. Advisory lock theo cặp (PT, ngày) và hội viên để chống overbooking & vượt quá số buổi gói
    PERFORM pg_advisory_xact_lock(
        hashtext('LHPT:' || p_MaNhanVien || ':' || p_NgayTap::text)::bigint
    );
    PERFORM pg_advisory_xact_lock(
        hashtext('HV_PT:' || p_MaHoiVien)::bigint
    );

    -- 1. Validate: nhân viên phải là HLV
    SELECT LoaiNhanVien INTO v_LoaiNV
    FROM public.NHAN_VIEN WHERE MaNhanVien = p_MaNhanVien;
    IF v_LoaiNV IS NULL OR v_LoaiNV <> 'HLV' THEN
        RAISE EXCEPTION 'Nhân viên % không phải HLV/PT', p_MaNhanVien;
    END IF;

    -- 2. Validate: giờ tập nằm trong giờ hoạt động chi nhánh (BR-44)
    SELECT GioMoCua, GioDongCua INTO v_GioMoCua, v_GioDongCua
    FROM public.CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh;
    IF p_BatDau < v_GioMoCua OR p_KetThuc > v_GioDongCua THEN
        RAISE EXCEPTION 'Khung giờ %-% ngoài giờ hoạt động (% - %) của CN %',
            p_BatDau, p_KetThuc, v_GioMoCua, v_GioDongCua, p_MaChiNhanh;
    END IF;

    -- 3. Validate & khóa gói PT 1-1 còn buổi khả dụng (tính cả các lịch 'Đã đặt' chưa hoàn thành)
    SELECT dkg.MaDangKy, dkg.MaGoi INTO v_MaDangKy, v_MaGoi
    FROM public.DANG_KY_GOI dkg
    JOIN public.GOI_DICH_VU g ON g.MaGoi = dkg.MaGoi
    WHERE dkg.MaHoiVien = p_MaHoiVien
      AND g.PhanLoaiDichVu = 'PT 1-1'
      AND dkg.TrangThai = 'Đang hiệu lực'
      AND p_NgayTap BETWEEN dkg.NgayBatDau AND dkg.NgayKetThuc
      AND (
          dkg.SoBuoiConLai - (
              SELECT COUNT(*) FROM public.LICH_HEN_PT lh
              WHERE lh.MaDangKy = dkg.MaDangKy AND lh.TrangThai = 'Đã đặt'
          )
      ) > 0
    ORDER BY dkg.NgayKetThuc ASC, dkg.MaDangKy ASC
    LIMIT 1
    FOR UPDATE OF dkg;
    IF v_MaDangKy IS NULL THEN
        RAISE EXCEPTION 'Hội viên % không có gói PT 1-1 còn buổi trong thời gian này',
            p_MaHoiVien;
    END IF;

    -- 4. Kiểm tra trạng thái dịch vụ tại chi nhánh (DEC-10, khóa FOR SHARE chống race với tạm ngừng)
    SELECT TrangThai INTO v_DvTrangThai
    FROM public.DICH_VU_CHI_NHANH
    WHERE MaChiNhanh = p_MaChiNhanh
      AND MaGoi      = v_MaGoi
    FOR SHARE;
    IF FOUND AND v_DvTrangThai = 'Tạm ngừng' THEN
        RAISE EXCEPTION 'Dịch vụ % hiện đang tạm ngừng tại chi nhánh %, không thể đặt lịch PT mới',
            v_MaGoi, p_MaChiNhanh USING ERRCODE = 'P0001';
    END IF;

    -- 5. Chống trùng lịch (đã được advisory lock bảo vệ)
    IF EXISTS (
        SELECT 1 FROM public.LICH_HEN_PT
        WHERE MaNhanVien = p_MaNhanVien
          AND TrangThai <> 'Hủy'
          AND NgayTap = p_NgayTap
          AND BatDau < p_KetThuc
          AND KetThuc > p_BatDau
    ) THEN
        RAISE EXCEPTION 'PT % đã có lịch trong khung giờ %-%',
            p_MaNhanVien, p_BatDau, p_KetThuc;
    END IF;

    -- 6. Insert gắn chặt MaDangKy — Trigger + Exclusion Constraint là lưới an toàn cuối
    INSERT INTO public.LICH_HEN_PT
        (MaLichHen, MaHoiVien, MaNhanVien, MaChiNhanh,
         NgayTap, BatDau, KetThuc, TrangThai, MaDangKy)
    VALUES
        (p_MaLichHen, p_MaHoiVien, p_MaNhanVien, p_MaChiNhanh,
         p_NgayTap, p_BatDau, p_KetThuc, 'Đã đặt', v_MaDangKy);
END;
$$;

-- B4. Official PT Appointment Rescheduling Procedure (F-03)
CREATE OR REPLACE PROCEDURE public.sp_doi_lich_hen_pt(
    IN p_MaLichHen    VARCHAR(20),
    IN p_MaChiNhanh   VARCHAR(10),
    IN p_MaNhanVien   VARCHAR(15),
    IN p_NgayTap      DATE,
    IN p_BatDau       TIME,
    IN p_KetThuc      TIME
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_lh          RECORD;
    v_loai_nv     VARCHAR(30);
    v_ma_goi      VARCHAR(15);
    v_dv_tt       VARCHAR(20);
BEGIN
    -- 1. Lock existing appointment first to read member & package consistently
    SELECT * INTO v_lh
    FROM public.LICH_HEN_PT
    WHERE MaLichHen = p_MaLichHen
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Không tìm thấy lịch hẹn PT %', p_MaLichHen USING ERRCODE = 'P0002';
    END IF;

    IF v_lh.TrangThai <> 'Đã đặt' THEN
        RAISE EXCEPTION 'Chỉ có thể dời lịch hẹn ở trạng thái Đã đặt (hiện tại: %)', v_lh.TrangThai USING ERRCODE = 'P0001';
    END IF;

    -- 2. Acquire advisory locks on destination (PT, date) and member
    PERFORM pg_advisory_xact_lock(
        hashtext('LHPT:' || p_MaNhanVien || ':' || p_NgayTap::text)::bigint
    );
    PERFORM pg_advisory_xact_lock(
        hashtext('HV_PT:' || v_lh.MaHoiVien)::bigint
    );

    -- 3. Validate trainer role
    SELECT LoaiNhanVien INTO v_loai_nv
    FROM public.NHAN_VIEN
    WHERE MaNhanVien = p_MaNhanVien;

    IF v_loai_nv IS NULL OR v_loai_nv <> 'HLV' THEN
        RAISE EXCEPTION 'Nhân viên % không phải HLV/PT', p_MaNhanVien USING ERRCODE = 'P0001';
    END IF;

    -- 4. Lock DANG_KY_GOI and check DICH_VU_CHI_NHANH FOR SHARE
    SELECT MaGoi INTO v_ma_goi
    FROM public.DANG_KY_GOI
    WHERE MaDangKy = v_lh.MaDangKy
    FOR UPDATE;

    SELECT TrangThai INTO v_dv_tt
    FROM public.DICH_VU_CHI_NHANH
    WHERE MaChiNhanh = p_MaChiNhanh
      AND MaGoi      = v_ma_goi
    FOR SHARE;

    IF FOUND AND v_dv_tt = 'Tạm ngừng' THEN
        RAISE EXCEPTION 'Dịch vụ % hiện đang tạm ngừng tại chi nhánh %, không thể dời lịch PT',
            v_ma_goi, p_MaChiNhanh USING ERRCODE = 'P0001';
    END IF;

    -- 5. Check trainer overlap excluding current appointment
    IF EXISTS (
        SELECT 1 FROM public.LICH_HEN_PT
        WHERE MaNhanVien = p_MaNhanVien
          AND MaLichHen <> p_MaLichHen
          AND TrangThai <> 'Hủy'
          AND NgayTap = p_NgayTap
          AND BatDau < p_KetThuc
          AND KetThuc > p_BatDau
    ) THEN
        RAISE EXCEPTION 'PT % đã có lịch trong khung giờ %-%',
            p_MaNhanVien, p_BatDau, p_KetThuc USING ERRCODE = 'P0001';
    END IF;

    -- 6. Perform update (triggers validate branch assignment, hours, and package validity)
    UPDATE public.LICH_HEN_PT
    SET MaChiNhanh = p_MaChiNhanh,
        MaNhanVien = p_MaNhanVien,
        NgayTap    = p_NgayTap,
        BatDau     = p_BatDau,
        KetThuc    = p_KetThuc
    WHERE MaLichHen = p_MaLichHen;
END;
$$;

-- ============================================================================
-- Permission Hardening for Step 10 Objects
-- ============================================================================

REVOKE ALL ON TABLE public.v_ton_kho_chi_nhanh FROM PUBLIC, fitnesslife_auth;
GRANT SELECT ON public.v_ton_kho_chi_nhanh TO fitnesslife_app, fitnesslife_hq;

REVOKE ALL ON FUNCTION public.fn_ctdv_kiem_tra_dich_vu_chi_nhanh() FROM PUBLIC, fitnesslife_app, fitnesslife_auth, fitnesslife_hq;
REVOKE ALL ON FUNCTION public.fn_kiem_tra_goi_pt_lich_hen() FROM PUBLIC, fitnesslife_app, fitnesslife_auth, fitnesslife_hq;

DO $$
BEGIN
    IF to_regprocedure('public.fn_truncate_checkin_global_id()') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.fn_truncate_checkin_global_id() FROM PUBLIC, fitnesslife_app, fitnesslife_auth, fitnesslife_hq';
    END IF;
END
$$;

REVOKE ALL ON PROCEDURE public.sp_cap_nhat_nguong_canh_bao_ton_kho(VARCHAR, VARCHAR, INTEGER)
    FROM PUBLIC, fitnesslife_auth;
GRANT EXECUTE ON PROCEDURE public.sp_cap_nhat_nguong_canh_bao_ton_kho(VARCHAR, VARCHAR, INTEGER)
    TO fitnesslife_app, fitnesslife_hq;

REVOKE ALL ON PROCEDURE public.sp_thanh_toan_hoa_don(VARCHAR, VARCHAR) FROM PUBLIC, fitnesslife_auth, fitnesslife_hq;
GRANT EXECUTE ON PROCEDURE public.sp_thanh_toan_hoa_don(VARCHAR, VARCHAR) TO fitnesslife_app;

REVOKE ALL ON PROCEDURE public.sp_dat_lich_hen_pt(VARCHAR, VARCHAR, VARCHAR, VARCHAR, DATE, TIME, TIME) FROM PUBLIC, fitnesslife_auth, fitnesslife_hq;
GRANT EXECUTE ON PROCEDURE public.sp_dat_lich_hen_pt(VARCHAR, VARCHAR, VARCHAR, VARCHAR, DATE, TIME, TIME) TO fitnesslife_app;

REVOKE ALL ON PROCEDURE public.sp_doi_lich_hen_pt(VARCHAR, VARCHAR, VARCHAR, DATE, TIME, TIME) FROM PUBLIC, fitnesslife_auth, fitnesslife_hq;
GRANT EXECUTE ON PROCEDURE public.sp_doi_lich_hen_pt(VARCHAR, VARCHAR, VARCHAR, DATE, TIME, TIME) TO fitnesslife_app;
