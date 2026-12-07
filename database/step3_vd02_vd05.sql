ALTER TABLE GOI_DICH_VU
  ADD COLUMN IF NOT EXISTS SoBuoiPT INTEGER NULL
  CHECK (SoBuoiPT IS NULL OR SoBuoiPT > 0);

ALTER TABLE DANG_KY_GOI
  ADD COLUMN IF NOT EXISTS SoBuoiConLai INTEGER NOT NULL DEFAULT 0
  CHECK (SoBuoiConLai >= 0);

-- REV-01: Liên kết trực tiếp lịch hẹn PT với gói đăng ký đã mua
ALTER TABLE LICH_HEN_PT
  ADD COLUMN IF NOT EXISTS MaDangKy VARCHAR(20) NULL
  REFERENCES DANG_KY_GOI(MaDangKy) ON UPDATE CASCADE ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_lhpt_madangky
  ON LICH_HEN_PT (MaDangKy)
  WHERE MaDangKy IS NOT NULL;

CREATE EXTENSION IF NOT EXISTS btree_gist;


-- BÀI TOÁN 2 — CHỐNG OVERBOOKING ĐẶT LỊCH PT
-- 1.1. EXCLUSION CONSTRAINT (lưới an toàn cuối ở mức vật lý)
ALTER TABLE LICH_HEN_PT
  DROP CONSTRAINT IF EXISTS ex_lichhenpt_overbooking;

ALTER TABLE LICH_HEN_PT
  ADD CONSTRAINT ex_lichhenpt_overbooking
  EXCLUDE USING gist (
      MaNhanVien WITH =,
      tsrange(NgayTap + BatDau, NgayTap + KetThuc, '[)') WITH &&
  )
  WHERE (TrangThai <> 'Hủy');

-- 1.2. INDEX hỗ trợ tra cứu lịch PT
CREATE INDEX IF NOT EXISTS idx_lhpt_nv_ngay
  ON LICH_HEN_PT (MaNhanVien, NgayTap, BatDau, KetThuc)
  WHERE TrangThai <> 'Hủy';

-- 1.3. TRIGGER kiểm tra PT thuộc chi nhánh tại thời điểm tập (BR-41)
CREATE OR REPLACE FUNCTION fn_kiem_tra_pt_tai_chi_nhanh()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM LICH_SU_CONG_TAC
        WHERE MaNhanVien = NEW.MaNhanVien
          AND MaChiNhanh = NEW.MaChiNhanh
          AND (NEW.NgayTap + NEW.BatDau) >= NgayBatDau
          AND (NgayKetThuc IS NULL OR (NEW.NgayTap + NEW.BatDau) <= NgayKetThuc)
          AND ChucVuTaiChiNhanh = 'HLV'
    ) THEN
        RAISE EXCEPTION
          'PT % KHÔNG công tác tại chi nhánh % vào thời điểm %',
          NEW.MaNhanVien, NEW.MaChiNhanh, (NEW.NgayTap + NEW.BatDau);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_kiem_tra_pt_cong_tac ON LICH_HEN_PT;
CREATE TRIGGER trg_kiem_tra_pt_cong_tac
BEFORE INSERT OR UPDATE OF MaNhanVien, MaChiNhanh, NgayTap, BatDau
ON LICH_HEN_PT
FOR EACH ROW EXECUTE FUNCTION fn_kiem_tra_pt_tai_chi_nhanh();

-- 1.3B. TRIGGER kiểm tra tính hợp lệ của LICH_HEN_PT.MaDangKy (Task A)
CREATE OR REPLACE FUNCTION fn_kiem_tra_goi_pt_lich_hen()
RETURNS TRIGGER AS $$
DECLARE
    v_dk_hv     VARCHAR(15);
    v_loai_dv   VARCHAR(20);
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.TrangThai = 'Đã hoàn thành' AND NEW.TrangThai <> 'Đã hoàn thành' THEN
        RAISE EXCEPTION 'Lịch hẹn % đã hoàn thành không thể chuyển về trạng thái %', OLD.MaLichHen, NEW.TrangThai;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.TrangThai = 'Đã hoàn thành' AND NEW.MaDangKy IS DISTINCT FROM OLD.MaDangKy THEN
        RAISE EXCEPTION 'Không thể thay đổi MaDangKy của lịch hẹn đã hoàn thành %', OLD.MaLichHen;
    END IF;

    IF NEW.TrangThai = 'Đã đặt' AND NEW.MaDangKy IS NULL THEN
        RAISE EXCEPTION 'Lịch hẹn PT mới % bắt buộc phải liên kết MaDangKy hợp lệ', NEW.MaLichHen;
    END IF;

    IF NEW.MaDangKy IS NOT NULL THEN
        SELECT d.MaHoiVien, g.PhanLoaiDichVu
        INTO v_dk_hv, v_loai_dv
        FROM DANG_KY_GOI d
        JOIN GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        WHERE d.MaDangKy = NEW.MaDangKy;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Không tìm thấy gói đăng ký %', NEW.MaDangKy;
        END IF;

        IF v_dk_hv <> NEW.MaHoiVien THEN
            RAISE EXCEPTION 'Gói đăng ký % thuộc hội viên %, không khớp hội viên %', NEW.MaDangKy, v_dk_hv, NEW.MaHoiVien;
        END IF;

        IF v_loai_dv <> 'PT 1-1' THEN
            RAISE EXCEPTION 'Gói đăng ký % không phải gói PT 1-1 (%)', NEW.MaDangKy, v_loai_dv;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_lhpt_kiem_tra_goi_pt ON LICH_HEN_PT;
CREATE TRIGGER trg_lhpt_kiem_tra_goi_pt
BEFORE INSERT OR UPDATE OF MaHoiVien, MaDangKy, TrangThai
ON LICH_HEN_PT
FOR EACH ROW EXECUTE FUNCTION fn_kiem_tra_goi_pt_lich_hen();

-- 1.4. TRIGGER xử lý trạng thái lịch hẹn (BR-37, BR-42, REV-01)
CREATE OR REPLACE FUNCTION fn_xu_ly_trang_thai_lich_hen()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.TrangThai = 'Đã hoàn thành' AND OLD.TrangThai <> 'Đã hoàn thành' THEN
        IF NEW.MaDangKy IS NOT NULL THEN
            UPDATE DANG_KY_GOI
            SET SoBuoiConLai = SoBuoiConLai - 1
            WHERE MaDangKy = NEW.MaDangKy
              AND MaHoiVien = NEW.MaHoiVien
              AND TrangThai = 'Đang hiệu lực'
              AND SoBuoiConLai > 0
              AND NEW.NgayTap BETWEEN NgayBatDau AND NgayKetThuc;
        ELSE
            UPDATE DANG_KY_GOI
            SET SoBuoiConLai = SoBuoiConLai - 1
            WHERE MaDangKy = (
                SELECT x.MaDangKy
                FROM DANG_KY_GOI x
                JOIN GOI_DICH_VU g ON g.MaGoi = x.MaGoi
                WHERE x.MaHoiVien = NEW.MaHoiVien
                  AND g.PhanLoaiDichVu = 'PT 1-1'
                  AND x.TrangThai = 'Đang hiệu lực'
                  AND x.SoBuoiConLai > 0
                  AND NEW.NgayTap BETWEEN x.NgayBatDau AND x.NgayKetThuc
                ORDER BY x.NgayKetThuc ASC
                LIMIT 1
            );
        END IF;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Không tìm thấy gói PT còn buổi của hội viên %', NEW.MaHoiVien;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_trang_thai_lich_hen ON LICH_HEN_PT;
CREATE TRIGGER trg_trang_thai_lich_hen
AFTER UPDATE OF TrangThai ON LICH_HEN_PT
FOR EACH ROW EXECUTE FUNCTION fn_xu_ly_trang_thai_lich_hen();

-- 1.5. STORED PROCEDURE sp_dat_lich_hen_pt
CREATE OR REPLACE PROCEDURE sp_dat_lich_hen_pt(
    p_MaLichHen    VARCHAR(20),
    p_MaHoiVien    VARCHAR(15),
    p_MaNhanVien   VARCHAR(15),
    p_MaChiNhanh   VARCHAR(10),
    p_NgayTap      DATE,
    p_BatDau       TIME,
    p_KetThuc      TIME
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_LoaiNV      VARCHAR(30);
    v_GioMoCua    TIME;
    v_GioDongCua  TIME;
    v_MaDangKy    VARCHAR(20);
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
    FROM NHAN_VIEN WHERE MaNhanVien = p_MaNhanVien;
    IF v_LoaiNV IS NULL OR v_LoaiNV <> 'HLV' THEN
        RAISE EXCEPTION 'Nhân viên % không phải HLV/PT', p_MaNhanVien;
    END IF;

    -- 2. Validate: giờ tập nằm trong giờ hoạt động chi nhánh (BR-44)
    SELECT GioMoCua, GioDongCua INTO v_GioMoCua, v_GioDongCua
    FROM CHI_NHANH WHERE MaChiNhanh = p_MaChiNhanh;
    IF p_BatDau < v_GioMoCua OR p_KetThuc > v_GioDongCua THEN
        RAISE EXCEPTION 'Khung giờ %-% ngoài giờ hoạt động (% - %) của CN %',
            p_BatDau, p_KetThuc, v_GioMoCua, v_GioDongCua, p_MaChiNhanh;
    END IF;

    -- 3. Validate & khóa gói PT 1-1 còn buổi khả dụng (tính cả các lịch 'Đã đặt' chưa hoàn thành)
    SELECT dkg.MaDangKy INTO v_MaDangKy
    FROM DANG_KY_GOI dkg
    JOIN GOI_DICH_VU g ON g.MaGoi = dkg.MaGoi
    WHERE dkg.MaHoiVien = p_MaHoiVien
      AND g.PhanLoaiDichVu = 'PT 1-1'
      AND dkg.TrangThai = 'Đang hiệu lực'
      AND p_NgayTap BETWEEN dkg.NgayBatDau AND dkg.NgayKetThuc
      AND (
          dkg.SoBuoiConLai - (
              SELECT COUNT(*) FROM LICH_HEN_PT lh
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

    -- 4. Chống trùng lịch (đã được advisory lock bảo vệ)
    IF EXISTS (
        SELECT 1 FROM LICH_HEN_PT
        WHERE MaNhanVien = p_MaNhanVien
          AND TrangThai <> 'Hủy'
          AND NgayTap = p_NgayTap
          AND BatDau < p_KetThuc
          AND KetThuc > p_BatDau
    ) THEN
        RAISE EXCEPTION 'PT % đã có lịch trong khung giờ %-%',
            p_MaNhanVien, p_BatDau, p_KetThuc;
    END IF;

    -- 5. Insert gắn chặt MaDangKy — Trigger + Exclusion Constraint là lưới an toàn cuối
    INSERT INTO LICH_HEN_PT
        (MaLichHen, MaHoiVien, MaNhanVien, MaChiNhanh,
         NgayTap, BatDau, KetThuc, TrangThai, MaDangKy)
    VALUES
        (p_MaLichHen, p_MaHoiVien, p_MaNhanVien, p_MaChiNhanh,
         p_NgayTap, p_BatDau, p_KetThuc, 'Đã đặt', v_MaDangKy);
END;
$$;


-- BÀI TOÁN 5 — HOA HỒNG PT THEO LỊCH SỬ CÔNG TÁC
-- 2.1. TRIGGER chống chồng lấn lịch sử công tác
CREATE OR REPLACE FUNCTION fn_kiem_tra_chong_lan_lich_su()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM LICH_SU_CONG_TAC
        WHERE MaNhanVien = NEW.MaNhanVien
          AND MaLichSu <> COALESCE(NEW.MaLichSu, '')
          AND NEW.NgayBatDau <= COALESCE(NgayKetThuc, 'infinity'::timestamp)
          AND COALESCE(NEW.NgayKetThuc, 'infinity'::timestamp) >= NgayBatDau
    ) THEN
        RAISE EXCEPTION
          'Lịch sử công tác của NV % bị chồng lấn thời gian', NEW.MaNhanVien;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_chong_lan_lich_su ON LICH_SU_CONG_TAC;
CREATE TRIGGER trg_chong_lan_lich_su
BEFORE INSERT OR UPDATE ON LICH_SU_CONG_TAC
FOR EACH ROW EXECUTE FUNCTION fn_kiem_tra_chong_lan_lich_su();

-- 2.2. INDEX hỗ trợ temporal join (cover cho fn_tinh_hoa_hong_pt_thang)
CREATE INDEX IF NOT EXISTS idx_lsct_nv_thoigian
  ON LICH_SU_CONG_TAC (MaNhanVien, NgayBatDau, NgayKetThuc)
  INCLUDE (MaChiNhanh, ChucVuTaiChiNhanh);

CREATE INDEX IF NOT EXISTS idx_lhpt_hoanthanh_ngaytap
  ON LICH_HEN_PT (NgayTap)
  WHERE TrangThai = 'Đã hoàn thành';

-- 2.3. FUNCTION tính hoa hồng PT theo tháng (temporal join)
CREATE OR REPLACE FUNCTION fn_tinh_hoa_hong_pt_thang(
    p_Thang          INT,
    p_Nam            INT,
    p_DonGiaHoaHong  NUMERIC DEFAULT 50000
)
RETURNS TABLE (
    MaNhanVien    VARCHAR(15),
    HoTen         VARCHAR(100),
    MaChiNhanh    VARCHAR(10),
    TenChiNhanh   VARCHAR(100),
    SoBuoiDay     BIGINT,
    TongHoaHong   NUMERIC(15,2)
)
LANGUAGE plpgsql STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT
        lh.MaNhanVien,
        nv.HoTen,
        ls.MaChiNhanh,
        cn.TenChiNhanh,
        COUNT(*)::BIGINT                             AS SoBuoiDay,
        (COUNT(*) * p_DonGiaHoaHong)::NUMERIC(15,2)  AS TongHoaHong
    FROM LICH_HEN_PT lh
    JOIN NHAN_VIEN         nv ON nv.MaNhanVien = lh.MaNhanVien
    JOIN LICH_SU_CONG_TAC  ls ON ls.MaNhanVien = lh.MaNhanVien
                              AND (lh.NgayTap + lh.BatDau) >= ls.NgayBatDau
                              AND (ls.NgayKetThuc IS NULL
                                   OR (lh.NgayTap + lh.BatDau) <= ls.NgayKetThuc)
    JOIN CHI_NHANH         cn ON cn.MaChiNhanh = ls.MaChiNhanh
    WHERE lh.TrangThai = 'Đã hoàn thành'
      AND EXTRACT(MONTH FROM lh.NgayTap) = p_Thang
      AND EXTRACT(YEAR  FROM lh.NgayTap) = p_Nam
    GROUP BY lh.MaNhanVien, nv.HoTen, ls.MaChiNhanh, cn.TenChiNhanh
    ORDER BY lh.MaNhanVien, ls.MaChiNhanh;
END;
$$;

-- 2.4. PROCEDURE báo cáo lương tháng
CREATE OR REPLACE PROCEDURE sp_bao_cao_luong_thang(p_Thang INT, p_Nam INT)
LANGUAGE plpgsql
AS $$
DECLARE r RECORD;
BEGIN
    RAISE NOTICE '===== BÁO CÁO LƯƠNG THÁNG %/% =====', p_Thang, p_Nam;
    FOR r IN SELECT * FROM fn_tinh_hoa_hong_pt_thang(p_Thang, p_Nam) LOOP
        RAISE NOTICE 'NV % (%) - CN % (%): % buổi, hoa hồng % đ',
            r.MaNhanVien, r.HoTen, r.MaChiNhanh, r.TenChiNhanh,
            r.SoBuoiDay, TO_CHAR(r.TongHoaHong, 'FM999G999G999');
    END LOOP;
END;
$$;
